import { useEffect, useMemo, useRef } from 'react';
import { BodyMap } from '../body/BodyMap';
import { ExercisePlayer } from '../anim/ExercisePlayer';
import { musclesInGroup } from '../data/groups';
import type { GroupId, Muscle, MuscleId } from '../data/types';
import { go, openExercise, type Route } from '../lib/router';
import type { PublicStats } from '../lib/analytics';
import { heatScale } from '../lib/heat';
import { useContent, useT } from '../i18n';
import { ArrowIcon } from './Icons';

export function AtlasSection({ route, stats }: { route: Route; stats: PublicStats | null }) {
  const t = useT();
  const { GROUPS, GROUP_BY_ID, MUSCLE_BY_ID } = useContent();
  const ctx = route.name === 'exercise' && route.from ? parseFrom(route.from) : route;
  const muscle = ctx.name === 'muscle' ? MUSCLE_BY_ID[ctx.id as MuscleId] : undefined;
  const groupId: GroupId | undefined = ctx.name === 'group' ? (ctx.id as GroupId) : muscle?.group;
  const group = groupId ? GROUP_BY_ID[groupId] : undefined;
  const panel = useRef<HTMLDivElement>(null);

  const selected = useMemo<MuscleId[]>(() => {
    if (muscle) return [muscle.id];
    if (ctx.name === 'group' && group) return musclesInGroup(group.id);
    return [];
  }, [muscle, group, ctx.name]);
  const related = useMemo<MuscleId[]>(() => (muscle && group ? musclesInGroup(group.id) : []), [muscle, group]);

  const lastSel = useRef<string>('');
  useEffect(() => {
    const key = selected.join();
    if (!key || key === lastSel.current) return;
    lastSel.current = key;
    if (matchMedia('(max-width: 60rem)').matches && panel.current) {
      const r = panel.current.getBoundingClientRect();
      if (r.top > innerHeight * 0.75) panel.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selected]);

  return (
    <section className="atlas shell" id="atlas" aria-labelledby="atlas-title">
      <div className="section-line">
        <h2 id="atlas-title">{t('atlas.title')}</h2>
        
      </div>

      <nav className="group-tabs" aria-label={t('atlas.groupsAria')}>
        {GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`group-tab ${groupId === g.id ? 'is-active' : ''}`}
            aria-pressed={groupId === g.id}
            onClick={() => go(groupId === g.id && !muscle ? '' : `group/${g.id}`)}
          >
            <span>{g.name}</span>
            <small>{musclesInGroup(g.id).length}</small>
          </button>
        ))}
      </nav>

      <div className="atlas__grid">
        <div className="atlas__body">
          <BodyMap
            selected={selected}
            related={related}
            onSelect={(id) => go(muscle?.id === id ? `group/${MUSCLE_BY_ID[id].group}` : `muscle/${id}`)}
            label={t('atlas.mapAria')}
          />
        </div>

        <div className="atlas__panel" ref={panel} aria-live="polite">
          {muscle ? (
            <MusclePanel m={muscle} route={route} key={muscle.id} />
          ) : group ? (
            <GroupPanel id={group.id} route={route} key={group.id} />
          ) : (
            <IntroPanel stats={stats} />
          )}
        </div>
      </div>
    </section>
  );
}

function parseFrom(from: string): Route {
  const [a, b] = from.split('/');
  if (a === 'muscle') return { name: 'muscle', id: b };
  if (a === 'group') return { name: 'group', id: b };
  return { name: 'home' };
}

function IntroPanel({ stats }: { stats: PublicStats | null }) {
  const t = useT();
  const { MUSCLE_BY_ID } = useContent();
  const popular = (stats?.topMuscles ?? []).filter((x) => MUSCLE_BY_ID[x.id as MuscleId]).slice(0, 5);
  const starters: MuscleId[] = popular.length ? (popular.map((p) => p.id) as MuscleId[]) : ['lats', 'pec-clavicular', 'delt-side', 'triceps-long', 'hamstrings'];
  return (
    <div className="panel panel--intro reveal">
      <p className="label">{t('intro.kicker')}</p>
      <h3 className="panel__title">{t('intro.title')}</h3>
      <p className="lead">{t('intro.lead')}</p>
      <h4 className="panel__h">{popular.length ? t('intro.popular') : t('intro.start')}</h4>
      <ul className="starters">
        {starters.map((id) => (
          <li key={id}>
            <button type="button" className="starter" onClick={() => go(`muscle/${id}`)}>
              <span>{MUSCLE_BY_ID[id].name}</span>
              <i lang="la">{MUSCLE_BY_ID[id].latin}</i>
              <ArrowIcon size={16} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function GroupPanel({ id, route }: { id: GroupId; route: Route }) {
  const t = useT();
  const { GROUP_BY_ID, MUSCLES, EXERCISE_BY_ID } = useContent();
  const g = GROUP_BY_ID[id];
  const muscles = MUSCLES.filter((m) => m.group === id);
  const exIds = [...new Set(muscles.flatMap((m) => m.exercises))].filter((e) => EXERCISE_BY_ID[e]);
  const subs = [...new Set(muscles.map((m) => m.sub).filter(Boolean))];
  return (
    <div className="panel reveal">
      <p className="label">{t('group.kicker')}</p>
      <h3 className="panel__title">{g.name}</h3>
      <p className="panel__tagline">{g.tagline}</p>
      <p className="lead">{g.overview}</p>
      <ul className="keys">
        {g.keys.map((k) => (
          <li key={k}>{k}</li>
        ))}
      </ul>

      <h4 className="panel__h">{t('group.muscles')} {subs.length > 0 && <span className="muted">· {subs.join(' · ')}</span>}</h4>
      <div className="muscle-list">
        {muscles.map((m) => (
          <button key={m.id} type="button" className="muscle-row" onClick={() => go(`muscle/${m.id}`)}>
            <span>
              <strong>{m.name}</strong>
              <small>{m.motion}</small>
            </span>
            <ArrowIcon size={16} />
          </button>
        ))}
      </div>

      <h4 className="panel__h">{t('group.exercises')}</h4>
      <div className="ex-grid">
        {exIds.slice(0, 6).map((e) => (
          <ExerciseCard key={e} id={e} route={route} />
        ))}
      </div>
    </div>
  );
}

function MusclePanel({ m, route }: { m: Muscle; route: Route }) {
  const t = useT();
  const { GROUP_BY_ID, EXERCISE_BY_ID } = useContent();
  const g = GROUP_BY_ID[m.group];
  const [min, max] = m.weeklySets;
  return (
    <article className="panel reveal">
      <button type="button" className="crumb" onClick={() => go(`group/${g.id}`)}>
        {g.name}
        {m.sub ? ` · ${m.sub}` : ''}
      </button>
      <h3 className="panel__title">{m.name}</h3>
      <p className="panel__names">
        <i lang="la">{m.latin}</i>
      </p>

      <div className="motion-card">
        <p className="label">{t('muscle.motion')}</p>
        <p>{m.motion}</p>
      </div>

      <div className="facts">
        <div>
          <h4 className="panel__h">{t('muscle.where')}</h4>
          <p>{m.location}</p>
        </div>
        <div>
          <h4 className="panel__h">{t('muscle.does')}</h4>
          <ul className="ticks">
            {m.actions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      </div>

      <h4 className="panel__h">{t('muscle.train')}</h4>
      <p>{m.howToTrain}</p>
      <ul className="keys">
        {m.tips.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>

      {m.fact && (
        <aside className="fact">
          <span className="label">{t('muscle.fact')}</span>
          <p>{m.fact}</p>
        </aside>
      )}

      <h4 className="panel__h">{t('muscle.best')}</h4>
      <div className="ex-grid">
        {m.exercises.filter((e) => EXERCISE_BY_ID[e]).map((e) => (
          <ExerciseCard key={e} id={e} route={route} highlight={m.id} />
        ))}
      </div>

      <div className="split">
        <div>
          <h4 className="panel__h">{t('muscle.mistakes')}</h4>
          <ul className="crosses">
            {m.mistakes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="panel__h">{t('muscle.sets')}</h4>
          <VolumeRange min={min} max={max} />
          <p className="muted small">{min === 0 ? t('muscle.setsUpTo', { max }) : t('muscle.setsRange', { min, max })}</p>
        </div>
      </div>

      <details className="anatomy">
        <summary>{t('muscle.anatomy')}</summary>
        <dl>
          <dt>{t('muscle.origin')}</dt>
          <dd>{m.origin}</dd>
          <dt>{t('muscle.insertion')}</dt>
          <dd>{m.insertion}</dd>
        </dl>
      </details>
    </article>
  );
}

export function VolumeRange({ min, max, scale = 24 }: { min: number; max: number; scale?: number }) {
  const t = useT();
  const left = (min / scale) * 100;
  const width = ((max - min) / scale) * 100;
  const gradient = heatScale(0.18, 1);
  return (
    <div className="vrange" role="img" aria-label={t('vrange.aria', { min, max })}>
      <span className="vrange__track" style={{ background: gradient }} />
      <span
        className="vrange__band"
        style={{
          left: `${left}%`,
          width: `${width}%`,
          background: gradient,
          backgroundSize: `${(100 / width) * 100}% 100%`,
          backgroundPosition: `${width >= 100 ? 0 : (left / (100 - width)) * 100}% 0`,
        }}
      />
      <span className="vrange__tick" style={{ left: 0 }}>0</span>
      <span className="vrange__tick" style={{ left: '50%' }}>{scale / 2}</span>
      <span className="vrange__tick" style={{ left: '100%' }}>{scale}</span>
    </div>
  );
}

export function ExerciseCard({ id, route, highlight }: { id: string; route: Route; highlight?: MuscleId }) {
  const t = useT();
  const { EXERCISE_BY_ID } = useContent();
  const e = EXERCISE_BY_ID[id];
  const isPrimary = highlight ? e.primary.includes(highlight) : true;
  return (
    <button type="button" className="ex-card" onClick={() => openExercise(id, route)}>
      <ExercisePlayer spec={e.anim} title={e.name} />
      <span className="ex-card__body">
        <strong>{e.name}</strong>
        <small>
          {e.sets} × {e.reps}
          {highlight && <em className={isPrimary ? 'role role--pri' : 'role role--sec'}>{isPrimary ? t('card.primary') : t('card.assists')}</em>}
        </small>
      </span>
    </button>
  );
}
