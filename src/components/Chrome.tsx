import { useEffect, useMemo, useState } from 'react';
import { go } from '../lib/router';
import { useScrollLock, useTheme } from '../lib/hooks';
import type { PublicStats } from '../lib/analytics';
import { useContent, useLang, useT } from '../i18n';
import { ALIASES } from '../data/aliases';
import { MoonIcon, SearchIcon, SunIcon } from './Icons';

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

/** The latissimus from behind, traced from the model. */
const BrandMark = () => (
  <svg className="brand-mark" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
    <path d="M6.4 3 5.7 4.9 5.4 9l1.4 5.5 2.9 6.3.5 3 2.8 2.7.8 1.4 1.7 1.1v-13.4L10.6 5.9Z" />
    <path d="M25.6 3 26.3 4.9 26.6 9l-1.4 5.5-2.9 6.3-.5 3-2.8 2.7-.8 1.4-1.7 1.1v-13.4l4.9-9.7Z" />
  </svg>
);

export function Header({ onSearch }: { onSearch: () => void }) {
  const [theme, toggleTheme] = useTheme();
  const { lang, toggle: toggleLang } = useLang();
  const t = useT();
  const [active, setActive] = useState('');
  useEffect(() => {
    const ids = ['atlas', 'program', 'science'];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    // While the atlas fills the screen the header has no background of its own.
    const past = new IntersectionObserver(([e]) => document.documentElement.classList.toggle('past-atlas', e.boundingClientRect.top < innerHeight * .12 || e.isIntersecting && e.boundingClientRect.top < 90), { threshold: [0, .02, .05, .1], rootMargin: '0px 0px -88% 0px' });
    const plan = document.getElementById('program');
    if (plan) past.observe(plan);
    return () => { io.disconnect(); past.disconnect(); };
  }, []);
  const link = (id: string, label: string) => (
    <a
      href={`#${id}`}
      aria-current={active === id ? 'location' : undefined}
      onClick={(e) => {
        e.preventDefault();
        if (!document.getElementById(id)) go('');
        requestAnimationFrame(() => scrollTo(id));
      }}
    >
      {label}
    </a>
  );
  return (
    <header className="masthead">
      <div className="header-inner">
        <a className="brand" href="#/" onClick={() => scrollTo('atlas')}>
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
      <nav className="tabs" aria-label={t('nav.aria')}>
        {link('atlas', t('nav.atlas'))}
        {link('program', t('nav.program'))}
        {link('science', t('nav.science'))}
        <button type="button" onClick={onSearch}>{t('search.button')}</button>
      </nav>
    </header>
  );
}

export function Footer({ stats }: { stats: PublicStats | null }) {
  const t = useT();
  const { lang } = useLang();
  const locale = lang === 'cs' ? 'cs-CZ' : 'en';
  return (
    <footer className="foot">
      <div className="shell">
        <div>
          <p>
            {t('footer.by')} <a href="https://adamp-iot.github.io/">Adam Picka</a>. {t('footer.hobby')}{' '}
            <a href="https://github.com/AdamP-Iot/muscle-atlas">{t('footer.source')}</a>
          </p>
          {stats && stats.total > 0 && <p>{t('footer.visits', { total: stats.total.toLocaleString(locale), today: stats.today.toLocaleString(locale) })}</p>}
        </div>
        <details>
          <summary>{t('footer.credits')}</summary>
          <p>
            {t('footer.model')}{' '}
            <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html" lang="en">BodyParts3D, © The Database Center for Life Science</a>,{' '}
            <a href="https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en" lang="en">CC BY-SA 2.1 JP</a>. {t('footer.changes')}
          </p>
          <p>{t('footer.videos')}</p>
        </details>
        <details>
          <summary>{t('footer.privacy')}</summary>
          <p>{t('privacy.count')}</p>
          <p>{t('privacy.local')}</p>
          <p>{t('privacy.video')}</p>
          <p>{t('privacy.contact')} <a href="mailto:adam.picka2@seznam.cz">adam.picka2@seznam.cz</a></p>
        </details>
      </div>
    </footer>
  );
}

type Kind = 'Muscle' | 'Exercise' | 'Group';
type Hit = { kind: Kind; label: string; sub: string; path: string; key: string };

const norm = (s: string) => s.replaceAll('\u00a0', ' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function SearchPalette({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { MUSCLES, EXERCISES, GROUPS, lang } = useContent();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  useScrollLock(true);

  const index = useMemo<Hit[]>(
    () =>
      [
        ...MUSCLES.map((m): Omit<Hit, 'key'> => ({ kind: 'Muscle', label: m.name, sub: m.sub && lang === 'cs' ? m.sub : m.latin, path: `muscle/${m.id}` })),
        ...EXERCISES.map((e): Omit<Hit, 'key'> => ({ kind: 'Exercise', label: e.name, sub: e.equipment, path: `exercise/${e.id}` })),
        ...GROUPS.map((g): Omit<Hit, 'key'> => ({ kind: 'Group', label: g.name, sub: g.tagline, path: `group/${g.id}` })),
      ].map((h) => ({ ...h, key: [h.label, h.sub, ALIASES[h.path.split('/')[1]] ?? ''].map(norm).join('\u0000') })),
    [MUSCLES, EXERCISES, GROUPS, lang],
  );

  const hits = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return index.filter((h) => h.kind !== 'Exercise').slice(0, 10);
    return index
      .map((h) => {
        const [l, s, a] = h.key.split('\u0000');
        const score = l.startsWith(n) ? 4 : l.includes(n) ? 3 : ` ${a}`.includes(` ${n}`) ? 2 : s.includes(n) || a.includes(n) ? 1 : 0;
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
