import { useEffect, useState } from 'react';
import { AtlasSection } from './components/Atlas';
import { Footer, Header, Hero, SearchPalette } from './components/Chrome';
import { ExerciseModal } from './components/ExerciseModal';
import { ProgramSection } from './components/Program';
import { ScienceSection } from './components/Science';
import { StatsPage } from './components/Stats';
import { fetchPublicStats, track, type PublicStats } from './lib/analytics';
import { useRoute } from './lib/router';
import { LangProvider, useT } from './i18n';

export function App() {
  return (
    <LangProvider>
      <Shell />
    </LangProvider>
  );
}

function Shell() {
  const t = useT();
  const route = useRoute();
  const [search, setSearch] = useState(false);
  const [stats, setStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    track({ type: 'pageview', path: location.hash || '/', ref: document.referrer });
    void fetchPublicStats().then(setStats);
  }, []);

  useEffect(() => {
    if (route.name === 'muscle' || route.name === 'group' || route.name === 'exercise') track({ type: route.name, id: route.id });
    if (route.name === 'exercise' && route.from) {
      const [kind, id] = route.from.split('/');
      if (kind === 'muscle' || kind === 'group') track({ type: kind, id });
    }
  }, [route]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.('input, textarea');
      if (!typing && (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'))) {
        e.preventDefault();
        setSearch(true);
      }
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, []);

  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="glowBlur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
      </svg>
      <a className="skip-link" href="#atlas" onClick={(e) => {
        e.preventDefault();
        document.getElementById('atlas')?.focus();
        document.getElementById('atlas')?.scrollIntoView();
      }}>
        {t('skip')}
      </a>
      <Header onSearch={() => setSearch(true)} />
      {route.name === 'stats' ? (
        <StatsPage />
      ) : (
        <main id="main">
          <Hero />
          <AtlasSection route={route} stats={stats} />
          <ProgramSection route={route} />
          <ScienceSection />
        </main>
      )}
      <Footer stats={stats} />
      {route.name === 'exercise' && <ExerciseModal id={route.id} route={route} />}
      {search && <SearchPalette onClose={() => setSearch(false)} />}
    </>
  );
}
