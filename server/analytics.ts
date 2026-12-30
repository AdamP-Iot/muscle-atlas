import { createHash, randomBytes } from 'node:crypto';
import { EXERCISE_IDS, GROUP_IDS, MUSCLE_IDS } from './ids.js';

type Cmd = (string | number)[];

interface Store {
  kind: 'upstash' | 'memory';
  exec(cmds: Cmd[]): Promise<unknown[]>;
}

function upstash(): Store | null {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return {
    kind: 'upstash',
    async exec(cmds) {
      const r = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(cmds),
      });
      if (!r.ok) throw new Error(`Upstash ${r.status}: ${await r.text()}`);
      const out = (await r.json()) as { result?: unknown; error?: string }[];
      return out.map((x) => (x.error ? null : x.result));
    },
  };
}

interface Mem {
  kv: Record<string, number | string>;
  sets: Record<string, string[]>;
  z: Record<string, Record<string, number>>;
}

function memory(): Store {
  const g = globalThis as unknown as { __maMem?: Mem; __maSave?: () => void; __maReady?: Promise<void> };
  if (!g.__maMem) {
    g.__maMem = { kv: {}, sets: {}, z: {} };
    g.__maReady = Promise.resolve();
    if (!process.env.VERCEL) {
      g.__maReady = (async () => {
        try {
          const fs = await import('node:fs/promises');
          const raw = await fs.readFile('.data/stats.json', 'utf8');
          Object.assign(g.__maMem!, JSON.parse(raw));
        } catch {}
      })();
      let t: ReturnType<typeof setTimeout> | undefined;
      g.__maSave = () => {
        clearTimeout(t);
        t = setTimeout(async () => {
          const fs = await import('node:fs/promises');
          await fs.mkdir('.data', { recursive: true });
          await fs.writeFile('.data/stats.json', JSON.stringify(g.__maMem));
        }, 300);
      };
    }
  }
  const m = g.__maMem;
  const run = (c: Cmd): unknown => {
    const [op, key, ...a] = c.map(String);
    switch (op) {
      case 'INCR':
        return (m.kv[key] = Number(m.kv[key] ?? 0) + 1);
      case 'GET':
        return m.kv[key] ?? null;
      case 'SET':
        if (a.includes('NX') && m.kv[key] !== undefined) return null;
        m.kv[key] = a[0];
        return 'OK';
      case 'MGET':
        return [key, ...a].map((k) => m.kv[k] ?? null);
      case 'PFADD': {
        const s = new Set(m.sets[key] ?? []);
        a.forEach((x) => s.add(x));
        m.sets[key] = [...s];
        return 1;
      }
      case 'PFCOUNT':
        return (m.sets[key] ?? []).length;
      case 'ZINCRBY': {
        const z = (m.z[key] ??= {});
        return (z[a[1]] = (z[a[1]] ?? 0) + Number(a[0]));
      }
      case 'ZREVRANGE': {
        const n = Number(a[1]) + 1;
        return Object.entries(m.z[key] ?? {})
          .sort((x, y) => y[1] - x[1])
          .slice(0, n)
          .flatMap(([k, v]) => [k, String(v)]);
      }
      case 'EXPIRE':
        return 1;
      default:
        throw new Error(`memory store: unsupported ${op}`);
    }
  };
  return {
    kind: 'memory',
    async exec(cmds) {
      await g.__maReady;
      const out = cmds.map(run);
      g.__maSave?.();
      return out;
    },
  };
}

const store = (): Store => upstash() ?? memory();

const P = 'ma:';
const TTL = 60 * 60 * 24 * 400;
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly|monitor/i;
const day = (d = new Date()) => d.toISOString().slice(0, 10);
const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

/** A random salt that exists for one day only. Once it expires, nobody can link a hash back to an address. */
const salts = new Map<string, string>();
async function saltFor(date: string): Promise<string> {
  const known = salts.get(date);
  if (known) return known;
  const key = `${P}salt:${date}`;
  const [, salt] = await store().exec([
    ['SET', key, randomBytes(16).toString('hex'), 'EX', 60 * 60 * 26, 'NX'],
    ['GET', key],
  ]);
  if (typeof salt !== 'string') throw new Error('no salt');
  salts.clear();
  salts.set(date, salt);
  return salt;
}

async function visitorHash(req: Request, date: string) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || '0';
  const ua = req.headers.get('user-agent') ?? '';
  return createHash('sha256').update(`${await saltFor(date)}|${ip}|${ua}`).digest('hex').slice(0, 20);
}

/** Enough for anyone clicking through the atlas, too little to inflate the numbers or use up the database plan. */
const PER_MINUTE = 60;
async function tooMany(visitor: string) {
  const key = `${P}rate:${visitor}:${Math.floor(Date.now() / 60000)}`;
  const [count] = await store().exec([['INCR', key], ['EXPIRE', key, 120]]);
  return Number(count) > PER_MINUTE;
}

const deviceOf = (w: unknown) => {
  const n = Number(w);
  if (!Number.isFinite(n) || n <= 0) return 'unknown';
  return n < 640 ? 'mobile' : n < 1024 ? 'tablet' : 'desktop';
};

function refHost(ref: unknown, self: string): string | null {
  if (typeof ref !== 'string' || !ref) return null;
  try {
    const h = new URL(ref).hostname.replace(/^www\./, '');
    return h && h !== self ? h.slice(0, 60) : null;
  } catch {
    return null;
  }
}

const has = (list: readonly string[], v: unknown): v is string => typeof v === 'string' && list.includes(v);

export async function handleTrack(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204 });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const ua = req.headers.get('user-agent') ?? '';
  if (BOT.test(ua)) return json({ ok: true, ignored: 'bot' });

  const text = await req.text();
  if (text.length > 2048) return json({ error: 'too large' }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: 'bad json' }, 400);
  }

  const d = day();
  let visitor: string;
  try {
    visitor = await visitorHash(req, d);
    if (await tooMany(visitor)) return json({ error: 'slow down' }, 429, { 'retry-after': '60' });
  } catch (e) {
    console.error(e);
    return json({ ok: false }, 502);
  }
  const cmds: Cmd[] = [];
  switch (body.type) {
    case 'pageview': {
      const self = new URL(req.url).hostname.replace(/^www\./, '');
      const country = (req.headers.get('x-vercel-ip-country') ?? 'unknown').slice(0, 8);
      cmds.push(
        ['INCR', `${P}views`],
        ['INCR', `${P}d:${d}:v`],
        ['EXPIRE', `${P}d:${d}:v`, TTL],
        ['PFADD', `${P}d:${d}:u`, visitor],
        ['EXPIRE', `${P}d:${d}:u`, TTL],
        ['ZINCRBY', `${P}z:country`, 1, country],
        ['ZINCRBY', `${P}z:device`, 1, deviceOf(body.w)],
      );
      const ref = refHost(body.ref, self);
      if (ref) cmds.push(['ZINCRBY', `${P}z:ref`, 1, ref]);
      break;
    }
    case 'muscle':
      if (!has(MUSCLE_IDS, body.id)) return json({ error: 'unknown muscle' }, 400);
      cmds.push(['ZINCRBY', `${P}z:muscle`, 1, body.id]);
      break;
    case 'exercise':
      if (!has(EXERCISE_IDS, body.id)) return json({ error: 'unknown exercise' }, 400);
      cmds.push(['ZINCRBY', `${P}z:exercise`, 1, body.id]);
      break;
    case 'group':
      if (!has(GROUP_IDS, body.id)) return json({ error: 'unknown group' }, 400);
      cmds.push(['ZINCRBY', `${P}z:group`, 1, body.id]);
      break;
    default:
      return json({ error: 'unknown event' }, 400);
  }
  try {
    await store().exec(cmds);
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ ok: false }, 502);
  }
}

const pairs = (flat: unknown, limit = 10) => {
  const a = Array.isArray(flat) ? (flat as string[]) : [];
  const out: { id: string; n: number }[] = [];
  for (let i = 0; i + 1 < a.length && out.length < limit; i += 2) out.push({ id: a[i], n: Number(a[i + 1]) });
  return out;
};

function authorized(req: Request) {
  const token = process.env.STATS_TOKEN;
  if (!token) return !process.env.VERCEL;
  const given = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (given.length !== token.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) diff |= given.charCodeAt(i) ^ token.charCodeAt(i);
  return diff === 0;
}

export async function handleStats(req: Request): Promise<Response> {
  if (req.method !== 'GET') return json({ error: 'GET only' }, 405);
  const s = store();
  const full = new URL(req.url).searchParams.get('scope') === 'full';
  const d = day();
  try {
    if (!full) {
      const [total, today, muscles, exercises] = await s.exec([
        ['GET', `${P}views`],
        ['PFCOUNT', `${P}d:${d}:u`],
        ['ZREVRANGE', `${P}z:muscle`, 0, 4, 'WITHSCORES'],
        ['ZREVRANGE', `${P}z:exercise`, 0, 4, 'WITHSCORES'],
      ]);
      return json(
        { total: Number(total ?? 0), today: Number(today ?? 0), topMuscles: pairs(muscles, 5), topExercises: pairs(exercises, 5) },
        200,
        { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' },
      );
    }
    if (!authorized(req)) return json({ error: 'unauthorized' }, 401);

    const days = Array.from({ length: 30 }, (_, i) => day(new Date(Date.now() - (29 - i) * 864e5)));
    const cmds: Cmd[] = [
      ['GET', `${P}views`],
      ['MGET', ...days.map((x) => `${P}d:${x}:v`)],
      ...days.map((x): Cmd => ['PFCOUNT', `${P}d:${x}:u`]),
      ...['muscle', 'exercise', 'group', 'country', 'ref', 'device'].map((k): Cmd => ['ZREVRANGE', `${P}z:${k}`, 0, 11, 'WITHSCORES']),
    ];
    const r = await s.exec(cmds);
    const views = (r[1] as (string | number | null)[]) ?? [];
    const uniques = r.slice(2, 32);
    const [muscle, exercise, group, country, ref, device] = r.slice(32).map((x) => pairs(x, 12));
    return json({
      store: s.kind,
      total: Number(r[0] ?? 0),
      days: days.map((date, i) => ({ date, views: Number(views[i] ?? 0), visitors: Number(uniques[i] ?? 0) })),
      muscle, exercise, group, country, ref, device,
    });
  } catch (e) {
    console.error(e);
    return json({ error: 'storage unavailable' }, 502);
  }
}
