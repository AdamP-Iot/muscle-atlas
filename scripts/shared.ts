import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { BuildOptions, Metafile } from 'esbuild';

export const root = path.resolve(import.meta.dirname, '..');
export const dist = path.join(root, 'dist');
export const publicDir = path.join(root, 'public');

export function esbuildOptions(dev: boolean): BuildOptions {
  return {
    entryPoints: [path.join(root, 'src/main.tsx')],
    outdir: path.join(dist, 'assets'),
    entryNames: dev ? '[name]' : '[name]-[hash]',
    bundle: true,
    format: 'esm',
    splitting: false,
    target: ['es2022', 'safari15'],
    jsx: 'automatic',
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    metafile: true,
    legalComments: 'none',
    logLevel: 'info',
    define: {
      'process.env.NODE_ENV': JSON.stringify(dev ? 'development' : 'production'),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
  };
}

export async function writeShell(meta: Metafile, opts: { dev: boolean }) {
  await mkdir(dist, { recursive: true });
  await cp(publicDir, dist, {
    recursive: true,
    filter: (src) => !src.endsWith('index.html'),
  });
  const outputs = Object.keys(meta.outputs).map((p) => path.relative(dist, path.resolve(root, p)));
  const js = outputs.find((p) => p.endsWith('.js'));
  const css = outputs.find((p) => p.endsWith('.css'));
  if (!js) throw new Error('No JS output produced');
  let html = await readFile(path.join(publicDir, 'index.html'), 'utf8');
  html = html
    .replace('%APP_JS%', `./${js.split(path.sep).join('/')}`)
    .replace('%APP_CSS%', css ? `<link rel="stylesheet" href="./${css.split(path.sep).join('/')}">` : '');
  if (opts.dev) {
    html = html.replace(
      '</body>',
      `<script>new EventSource('/__reload').onmessage=()=>location.reload()</script></body>`,
    );
  }
  await writeFile(path.join(dist, 'index.html'), html);
}

export async function clean() {
  await rm(dist, { recursive: true, force: true });
}
