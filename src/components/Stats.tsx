import { useEffect, useState } from 'react';
import { useContent, useLang, useT } from '../i18n';
import type { GroupId, MuscleId } from '../data/types';
import { go } from '../lib/router';
import { BackIcon, ChartIcon } from './Icons';

interface Full {
  store: 'upstash' | 'memory';
  total: number;
  days: { date: string; views: number; visitors: number }[];
  muscle: { id: string; n: number }[];
  exercise: { id: string; n: number }[];
  group: { id: string; n: number }[];
  country: { id: string; n: number }[];
  ref: { id: string; n: number }[];
  device: { id: string; n: number }[];
}

const KEY = 'ma-stats-token';

export function StatsPage() {
  const t = useT();
  const { lang } = useLang();
  const { EXERCISE_BY_ID, GROUP_BY_ID, MUSCLE_BY_ID } = useContent();
  const locale = lang === 'cs' ? 'cs-CZ' : 'en';
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [input, setInput] = useState('');
  const [data, setData] = useState<Full | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async (tok: string) => {
    setLoading(true);
    setErr(null);
    try {
      const r = await fetch('/api/stats?scope=full', { headers: tok ? { authorization: `Bearer ${tok}` } : {} });
      if (r.status === 401) throw new Error(t('stats.wrongToken'));
      if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) throw new Error(t('stats.noApi'));
      setData(await r.json());
      try {
        localStorage.setItem(KEY, tok);
      } catch {}
    } catch (e) {
      setErr((e as Error).message);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(token);
  }, [token]);

  const last7 = data?.days.slice(-7) ?? [];
  const sum = (a: { views: number; visitors: number }[], k: 'views' | 'visitors') => a.reduce((s, x) => s + x[k], 0);

  return (
    <main className="stats shell" id="main">
      <button type="button" className="crumb" onClick={() => go('')}>
        <BackIcon size={16} /> {t('stats.back')}
      </button>
      <div className="section-line">
        <h1>
          <ChartIcon size={28} /> {t('stats.title')}
        </h1>
        <p className="section-sub">{t('stats.sub')}</p>
      </div>

      {err && (
        <form
          className="token-form"
          onSubmit={(e) => {
            e.preventDefault();
            setToken(input.trim());
          }}
        >
          <p>{err}</p>
          <label>
            {t('stats.token')}
            <input type="password" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="current-password" />
          </label>
          <button className="button button-primary" type="submit" disabled={loading}>
            {t('stats.unlock')}
          </button>
        </form>
      )}

      {data && (
        <>
          {data.store === 'memory' && (
            <p className="notice">
              {t('stats.memory')}
            </p>
          )}
          <dl className="kpis">
            <div><dt>{t('stats.allViews')}</dt><dd>{data.total.toLocaleString(locale)}</dd></div>
            <div><dt>{t('stats.views7')}</dt><dd>{sum(last7, 'views').toLocaleString(locale)}</dd></div>
            <div><dt>{t('stats.today')}</dt><dd>{(data.days.at(-1)?.visitors ?? 0).toLocaleString(locale)}</dd></div>
            <div><dt>{t('stats.visitors30')}</dt><dd>{sum(data.days, 'visitors').toLocaleString(locale)}</dd></div>
          </dl>
          <DailyChart days={data.days} locale={locale} />
          <p className="muted small">{t('stats.footnote')}</p>
          <div className="toplists">
            <TopList title={t('stats.muscles')} rows={data.muscle} label={(id) => MUSCLE_BY_ID[id as MuscleId]?.name ?? id} link={(id) => `muscle/${id}`} />
            <TopList title={t('stats.exercises')} rows={data.exercise} label={(id) => EXERCISE_BY_ID[id]?.name ?? id} link={(id) => `exercise/${id}`} />
            <TopList title={t('stats.groups')} rows={data.group} label={(id) => GROUP_BY_ID[id as GroupId]?.name ?? id} link={(id) => `group/${id}`} />
            <TopList title={t('stats.countries')} rows={data.country} label={(c) => countryName(c, locale)} />
            <TopList title={t('stats.referrers')} rows={data.ref} label={(x) => x} />
            <TopList title={t('stats.devices')} rows={data.device} label={(x) => (['mobile', 'tablet', 'desktop'].includes(x) ? t(`device.${x as 'mobile'}`) : t('device.unknown'))} />
          </div>
        </>
      )}
    </main>
  );
}

function countryName(code: string, locale: string) {
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

function DailyChart({ days, locale }: { days: Full['days']; locale: string }) {
  const t = useT();
  const max = Math.max(1, ...days.map((d) => d.views));
  const W = 720;
  const H = 200;
  const bw = W / days.length;
  const [hover, setHover] = useState<number | null>(null);
  const h = hover !== null ? days[hover] : days.at(-1)!;
  return (
    <figure className="chart">
      <figcaption>
        <span>{t('stats.chart')}</span>
        <span className="chart__read">
          <b>{new Date(h.date).toLocaleDateString(locale, { month: 'short', day: 'numeric' })}</b> {h.views} {t('stats.views')} · {h.visitors} {t('stats.visitors')}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label={t('stats.chartAria')} onPointerLeave={() => setHover(null)}>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} className="chart__grid" x1="0" x2={W} y1={H - H * f} y2={H - H * f} />
        ))}
        {days.map((d, i) => {
          const vh = (d.views / max) * (H - 8);
          const uh = (d.visitors / max) * (H - 8);
          return (
            <g key={d.date} onPointerEnter={() => setHover(i)}>
              <rect className="chart__hit" x={i * bw} y={0} width={bw} height={H} />
              <rect className={`chart__bar ${hover === i ? 'is-hover' : ''}`} x={i * bw + 2} y={H - vh} width={bw - 4} height={vh} rx="2" />
              <rect className="chart__bar2" x={i * bw + bw * 0.3} y={H - uh} width={bw * 0.4} height={uh} rx="1.5" />
              {i % 5 === 4 && (
                <text className="chart__label" x={i * bw + bw / 2} y={H + 16} textAnchor="middle">
                  {d.date.slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="legend">
        <span><i className="sw sw--views" /> {t('stats.legendViews')}</span>
        <span><i className="sw sw--visitors" /> {t('stats.legendVisitors')}</span>
      </div>
    </figure>
  );
}

function TopList({ title, rows, label, link }: { title: string; rows: { id: string; n: number }[]; label: (id: string) => string; link?: (id: string) => string }) {
  const t = useT();
  const { lang } = useLang();
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section className="toplist">
      <h3>{title}</h3>
      {rows.length === 0 && <p className="muted small">{t('stats.noData')}</p>}
      <ol>
        {rows.map((r) => (
          <li key={r.id}>
            <span className="toplist__bar" style={{ width: `${(r.n / max) * 100}%` }} />
            {link ? (
              <a href={`#/${link(r.id)}`}>{label(r.id)}</a>
            ) : (
              <span>{label(r.id)}</span>
            )}
            <b>{r.n.toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en')}</b>
          </li>
        ))}
      </ol>
    </section>
  );
}
