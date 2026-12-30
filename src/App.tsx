import { useEffect, useState } from 'react';
import { AtlasSection } from './components/Atlas';
import { Footer, Header, SearchPalette } from './components/Chrome';
import { ExerciseDialog } from './components/ExerciseDialog';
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
          <AtlasSection route={route} />
          <ProgramSection route={route} />
          <ScienceSection />
        </main>
      )}
      <Footer stats={stats} />
      {route.name === 'exercise' && <ExerciseDialog id={route.id} route={route} />}
      {search && <SearchPalette onClose={() => setSearch(false)} />}
    </>
  );
}
