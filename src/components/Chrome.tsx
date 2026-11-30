import { useEffect, useMemo, useState } from 'react';
import { ExercisePlayer } from '../anim/ExercisePlayer';
import { go } from '../lib/router';
import { useScrollLock, useTheme } from '../lib/hooks';
import type { PublicStats } from '../lib/analytics';
import { useContent, useLang, useT } from '../i18n';
import { ArrowIcon, MoonIcon, SearchIcon, SunIcon } from './Icons';

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const FlagCZ = () => (
  <svg viewBox="0 0 30 20" width="24" height="16" aria-hidden="true">
    <rect width="30" height="10" fill="#fff" />
    <rect y="10" width="30" height="10" fill="#d7141a" />
    <path d="M0 0 15 10 0 20Z" fill="#11457e" />
  </svg>
);

const FlagUK = () => (
  <svg viewBox="0 0 60 30" width="24" height="16" aria-hidden="true">
    <clipPath id="uk-s">
      <path d="M0 0v30h60V0z" />
    </clipPath>
    <clipPath id="uk-t">
      <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
    </clipPath>
    <g clipPath="url(#uk-s)">
      <path d="M0 0v30h60V0z" fill="#012169" />
      <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
      <path d="M0 0l60 30m0-30L0 30" clipPath="url(#uk-t)" stroke="#c8102e" strokeWidth="4" />
      <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
      <path d="M30 0v30M0 15h60" stroke="#c8102e" strokeWidth="6" />
    </g>
  </svg>
);

const BrandMark = () => (
  <span className="brand-mark" aria-hidden="true">
    <i />
  </span>
);

export function Header({ onSearch }: { onSearch: () => void }) {
  const [theme, toggleTheme] = useTheme();
  const { lang, toggle: toggleLang } = useLang();
  const t = useT();
  const [active, setActive] = useState('');
  useEffect(() => {
    const ids = ['top', 'atlas', 'program', 'science'];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  const link = (id: string, label: string) => (
    <a
      href={`#${id}`}
      aria-current={active === id ? 'location' : undefined}
      onClick={(e) => {
        e.preventDefault();
        scrollTo(id);
      }}
    >
      {label}
    </a>
  );
  return (
    <header className="masthead">
      <div className="header-inner">
        <a className="brand" href="#/" onClick={() => scrollTo('top')}>
          <BrandMark />
          Muscle Atlas
        </a>
        <div className="header-actions">
          <nav aria-label={t('nav.aria')} id="site-nav">
            {link('atlas', t('nav.atlas'))}
            {link('program', t('nav.program'))}
            {link('science', t('nav.science'))}
          </nav>
          <button type="button" className="search-trigger" onClick={onSearch} aria-label={t('search.aria')}>
            <SearchIcon size={17} />
            <span>{t('search.button')}</span>
            <kbd>/</kbd>
          </button>
          <button type="button" className="lang-button" onClick={toggleLang} aria-label={t('lang.switch')} title={t('lang.switch')} lang={lang === 'en' ? 'cs' : 'en'}>
            {lang === 'en' ? <FlagCZ /> : <FlagUK />}
            <span>{t('lang.label')}</span>
          </button>
          <button type="button" className="icon-button" onClick={toggleTheme} aria-label={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}>
            {theme === 'dark' ? <SunIcon size={19} /> : <MoonIcon size={19} />}
          </button>
        </div>
      </div>
    </header>
  );
}

const FEATURED = ['rdl', 'lat-pulldown', 'lateral-raise', 'overhead-extension', 'hip-thrust', 'machine-fly'];

export function Hero() {
  const t = useT();
  const { EXERCISE_BY_ID, MUSCLE_BY_ID } = useContent();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setI((x) => (x + 1) % FEATURED.length), 9000);
    return () => clearInterval(timer);
  }, [paused, i]);
  const e = EXERCISE_BY_ID[FEATURED[i]];
  return (
    <section className="intro" id="top" aria-labelledby="intro-title">
      <div className="shell intro-inner">
        <h1 id="intro-title" className="intro-title">
          <span>Muscle</span> <span>Atlas</span>
        </h1>
        <div className="intro-body">
          <p className="intro-tagline">{t('hero.tagline')}</p>
          <div className="scale">
            <span className="scale-bar" aria-hidden="true" />
            <span className="scale-labels">
              <span>{t('hero.cold')}</span>
              <span>{t('hero.hot')}</span>
            </span>
          </div>
        </div>
        <figure className="intro-figure" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="intro-stage">
            <ExercisePlayer spec={e.anim} title={e.name} key={e.id} ratio={1} />
          </div>
          <figcaption>
            <button type="button" className="intro-open" onClick={() => go(`exercise/${e.id}`)}>
              <strong>{e.name}</strong>
              <span>{MUSCLE_BY_ID[e.primary[0]].name}</span>
            </button>
            <button type="button" className="icon-button" onClick={() => setI((x) => (x + 1) % FEATURED.length)} aria-label={t('hero.next')}>
              <ArrowIcon size={18} />
            </button>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

export function Footer({ stats }: { stats: PublicStats | null }) {
  const t = useT();
  const { lang } = useLang();
  const locale = lang === 'cs' ? 'cs-CZ' : 'en';
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div className="footer-about">
          <p className="brand">
            <BrandMark />
            Muscle Atlas
          </p>
          <p>
            {t('footer.builtBy')} <a href="https://adamp-iot.github.io/" target="_blank" rel="noopener">Adam Picka</a>. {t('footer.with')}
          </p>
        </div>
        <div className="footer-meta">
          {stats && (
            <p className="visits">
              {stats.total.toLocaleString(locale)} {t('footer.visits')} · {stats.today.toLocaleString(locale)} {t('footer.today')}
            </p>
          )}
          <a className="footer-link" href="https://github.com/AdamP-Iot/muscle-atlas" target="_blank" rel="noopener">
            {t('footer.source')}
          </a>
        </div>
      </div>
    </footer>
  );
}

type Kind = 'Muscle' | 'Exercise' | 'Group';
type Hit = { kind: Kind; label: string; sub: string; path: string; key: string };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function SearchPalette({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { MUSCLES, EXERCISES, GROUPS } = useContent();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  useScrollLock(true);

  const index = useMemo<Hit[]>(
    () =>
      [
        ...MUSCLES.map((m): Omit<Hit, 'key'> => ({ kind: 'Muscle', label: m.name, sub: m.latin, path: `muscle/${m.id}` })),
        ...EXERCISES.map((e): Omit<Hit, 'key'> => ({ kind: 'Exercise', label: e.name, sub: e.equipment, path: `exercise/${e.id}` })),
        ...GROUPS.map((g): Omit<Hit, 'key'> => ({ kind: 'Group', label: g.name, sub: g.tagline, path: `group/${g.id}` })),
      ].map((h) => ({ ...h, key: `${norm(h.label)}\u0000${norm(h.sub)}` })),
    [MUSCLES, EXERCISES, GROUPS],
  );

  const hits = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return index.filter((h) => h.kind !== 'Exercise').slice(0, 10);
    return index
      .map((h) => {
        const [l, s] = h.key.split('\u0000');
        const score = l.startsWith(n) ? 3 : l.includes(n) ? 2 : s.includes(n) ? 1 : 0;
        return { h, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((x) => x.h);
  }, [q, index]);

  const pick = (h: Hit) => {
    go(h.path);
    onClose();
    if (h.kind !== 'Exercise') setTimeout(() => scrollTo('atlas'), 30);
  };
  return (
    <div className="modal modal--search" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="search" role="dialog" aria-modal="true" aria-label={t('search.button')}>
        <div className="search__field">
          <SearchIcon />
          <input
            autoFocus
            value={q}
            placeholder={t('search.placeholder')}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') setIdx((i) => Math.min(hits.length - 1, i + 1));
              if (e.key === 'ArrowUp') setIdx((i) => Math.max(0, i - 1));
              if (e.key === 'Enter' && hits[idx]) pick(hits[idx]);
            }}
            aria-label={t('search.button')}
          />
          <kbd>esc</kbd>
        </div>
        <ul className="search__list" role="listbox">
          {hits.map((h, i) => (
            <li key={h.path} role="option" aria-selected={i === idx}>
              <button type="button" className={i === idx ? 'is-active' : ''} onMouseEnter={() => setIdx(i)} onClick={() => pick(h)}>
                <em>{t(`search.kind.${h.kind}` as const)}</em>
                <span>
                  <strong>{h.label}</strong>
                  <small>{h.sub}</small>
                </span>
              </button>
            </li>
          ))}
          {hits.length === 0 && <li className="search__empty">{t('search.empty')}</li>}
        </ul>
      </div>
    </div>
  );
}
