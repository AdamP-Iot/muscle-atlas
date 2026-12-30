import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import { context, type Plugin } from 'esbuild';
import { clean, dist, esbuildOptions, root, writeShell } from './shared.ts';
import trackHandler from '../api/track.ts';
import statsHandler from '../api/stats.ts';

const PORT = Number(process.env.PORT ?? 5173);
const watch = !process.argv.includes('--no-watch');
const clients = new Set<ServerResponse>();

const reloadPlugin: Plugin = {
  name: 'shell-and-reload',
  setup(b) {
    b.onEnd(async (res) => {
      if (res.errors.length || !res.metafile) return;
      await writeShell(res.metafile, { dev: watch });
      for (const c of clients) c.write('data: reload\n\n');
    });
  },
};

await clean();
const ctx = await context({ ...esbuildOptions(watch), plugins: [reloadPlugin] });
if (watch) await ctx.watch();
else {
  await ctx.rebuild();
  await ctx.dispose();
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
};

// `npm start` answers with the same security headers as Vercel, so a broken policy shows up here first.
const vercel = JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
const secure = watch ? {} : Object.fromEntries(vercel.headers.at(-1)!.headers.filter((h) => !h.key.startsWith('Strict')).map((h) => [h.key, h.value]));

const apiRoutes: Record<string, { fetch(r: Request): Promise<Response> | Response }> = {
  '/api/track': trackHandler,
  '/api/stats': statsHandler,
};

async function toWebRequest(req: IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
  if (!headers.has('x-forwarded-for')) headers.set('x-forwarded-for', req.socket.remoteAddress ?? '');
  return new Request(`http://localhost:${PORT}${req.url}`, {
    method: req.method,
    headers,
    body: ['GET', 'HEAD'].includes(req.method ?? 'GET') ? undefined : Buffer.concat(chunks),
  });
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  const api = apiRoutes[url.pathname];
  if (api) {
    try {
      const out = await api.fetch(await toWebRequest(req));
      res.writeHead(out.status, Object.fromEntries(out.headers));
      res.end(Buffer.from(await out.arrayBuffer()));
    } catch (e) {
      console.error(e);
      res.writeHead(500).end('API error');
    }
    return;
  }

  let file = path.join(dist, decodeURIComponent(url.pathname));
  if (!file.startsWith(dist)) return void res.writeHead(403).end();
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
  } catch {
    file = path.join(dist, 'index.html');
  }
  try {
    await stat(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream', ...secure });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(PORT, () => console.log(`\n  Muscle Atlas running at http://localhost:${PORT}\n`));
