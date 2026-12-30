// node tools/thumbs.mjs   Draws public/model/exercises/<id>.webp: the body with the worked muscles lit up.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..');
const entry = `
  import { createViewer } from './src/body3d/viewer.ts';
  import { EXERCISES } from './src/data/exercises.ts';
  const canvas = document.querySelector('canvas');
  const v = await createViewer({ canvas, url: '/body.glb', still: true, dark: false, onProgress() {}, onHover() {}, onSelect() {}, onFacing() {} });
  await new Promise((r) => setTimeout(r, 200));
  window.ids = EXERCISES.map((e) => e.id);
  window.show = async (id) => {
    const e = EXERCISES.find((x) => x.id === id);
    const tones = Object.fromEntries([...e.secondary.map((m) => [m, 'secondary']), ...e.primary.map((m) => [m, 'primary'])]);
    v.set({ selected: [], tones, layer: 'surface' });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    v.zoom(1.12);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  };`;
const js = (await build({ stdin: { contents: entry, resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', write: false })).outputFiles[0].text;
const glb = await readFile(path.join(root, 'public/model/body.glb'));
const server = createServer((req, res) => {
  if (req.url === '/body.glb') return res.end(glb);
  if (req.url === '/r.js') return res.writeHead(200, { 'content-type': 'text/javascript' }).end(js);
  res.writeHead(200, { 'content-type': 'text/html' }).end('<body style="margin:0;background:transparent"><div style="width:960px;height:720px"><canvas style="display:block;width:100%;height:100%"></canvas></div><script type="module" src="/r.js"></script>');
}).listen(0);
const out = path.join(root, 'public/model/exercises');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
await page.goto(`http://localhost:${server.address().port}/`);
await page.waitForFunction('window.show', undefined, { timeout: 60000 });
const png = process.argv[2];
await mkdir(png, { recursive: true });
for (const id of await page.evaluate('window.ids')) {
  await page.evaluate((x) => window.show(x), id);
  await writeFile(path.join(png, `${id}.png`), await page.screenshot({ omitBackground: true }));
}
await browser.close();
server.close();
