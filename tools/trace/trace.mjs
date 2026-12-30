// node tools/trace/trace.mjs <out-dir>   (needs playwright; draws public/model/body.glb and saves the id images)
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2];
await mkdir(out, { recursive: true });
const js = (await build({ entryPoints: [path.join(import.meta.dirname, 'render.ts')], bundle: true, format: 'esm', write: false })).outputFiles[0].text;
const glb = await readFile(path.join(import.meta.dirname, '../../public/model/body.glb'));
const server = createServer((req, res) => {
  if (req.url === '/body.glb') return res.end(glb);
  if (req.url === '/r.js') return res.writeHead(200, { 'content-type': 'text/javascript' }).end(js);
  res.writeHead(200, { 'content-type': 'text/html' }).end('<body><script type="module" src="/r.js"></script>');
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.goto(`http://localhost:${server.address().port}/`);
await page.waitForFunction('window.shoot');
const deep = ['traps-upper', 'traps-mid', 'delt-rear', 'glute-max', 'gastrocnemius', 'lats', 'tendon'];
for (const [name, back, hidden] of [['front', false, []], ['front-deep', false, ['biceps', 'pec-clavicular', 'pec-sternal']], ['back', true, []], ['back-deep', true, deep]]) {
  const url = await page.evaluate(([b, h]) => window.shoot(b, h), [back, hidden]);
  await writeFile(path.join(out, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
}
await writeFile(path.join(out, 'names.json'), JSON.stringify(await page.evaluate('window.names')));
await browser.close();
server.close();
