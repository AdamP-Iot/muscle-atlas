import { useEffect, useMemo, useRef } from 'react';
import { Stage, hint } from '../body3d/Stage';
import { COVERED_BY } from '../body3d/anatomy';
import { musclesInGroup } from '../data/groups';
import type { GroupId, Muscle, MuscleId } from '../data/types';
import { useContent, useT } from '../i18n';
import { go, openExercise, type Route } from '../lib/router';

function parseFrom(from: string): Route {
  const [a, b] = from.split('/');
  if (a === 'muscle' || a === 'group') return { name: a, id: b };
  return { name: 'home' };
}

export function AtlasSection({ route }: { route: Route }) {
  const { GROUP_BY_ID, MUSCLE_BY_ID, EXERCISE_BY_ID } = useContent();
  const exercise = route.name === 'exercise' ? EXERCISE_BY_ID[route.id] : undefined;
  const tones = useMemo(() => exercise && Object.fromEntries([
    ...exercise.secondary.map((m) => [m, 'secondary'] as const), ...exercise.primary.map((m) => [m, 'primary'] as const),
  ]) as Partial<Record<MuscleId, 'primary' | 'secondary'>> | undefined, [exercise]);
  const at = route.name === 'exercise' && route.from ? parseFrom(route.from) : route;
  const muscle = at.name === 'muscle' ? MUSCLE_BY_ID[at.id as MuscleId] : undefined;
  const group = at.name === 'group' ? GROUP_BY_ID[at.id as GroupId] : undefined;
  const panel = useRef<HTMLDivElement>(null);
  const selected = useMemo<MuscleId[]>(() => (muscle ? [muscle.id] : group ? musclesInGroup(group.id) : []), [muscle, group]);

  const shown = useRef(selected.join());
  useEffect(() => {
    const now = selected.join();
    if (now === shown.current) return;
    shown.current = now;
    // Side by side on wide screens: a new muscle starts at the top of its own text.
    if (matchMedia('(min-width: 60rem)').matches && scrollY > 80) document.getElementById('atlas')?.scrollIntoView({ block: 'start' });
  }, [selected]);

  return (
    <section className="atlas" id="atlas" tabIndex={-1} aria-labelledby="atlas-title">
      <div className="stage-hold">
      <Stage
        selected={selected}
        tones={tones}
        onSelect={(id) => go(id ? `muscle/${id}` : '')}
        onDetails={() => panel.current?.scrollIntoView({ behavior: 'smooth',  block: 'start' })}
      />
      </div>
      <div className="panel" ref={panel}>
        {muscle ? <MusclePanel key={muscle.id} m={muscle} route={route} /> : group ? <GroupPanel key={group.id} id={group.id} route={route} /> : <IndexPanel />}
      </div>
    </section>
  );
}

function IndexPanel() {
  const t = useT();
  const { GROUPS, MUSCLES } = useContent();
  return (
    <>
      <h1 id="atlas-title" className="panel__name">Muscle Atlas</h1>
      <p className="panel__lead">{t('index.lead')}</p>
      <div className="index">
        {GROUPS.map((g) => {
          const muscles = MUSCLES.filter((m) => m.group === g.id);
          return (
            <section key={g.id}>
              <a className="index__group" href={`#/group/${g.id}`}>
                <img src={`./model/groups/${g.id}.webp`} alt="" width={560} height={560} loading="lazy" decoding="async" />
                <h2>{g.name}</h2>
              </a>
              <ul>
                {muscles.map((m) => (
                  <li key={m.id}>
                    <a href={`#/muscle/${m.id}`} onPointerEnter={() => hint.show(m.id)} onPointerLeave={() => hint.show(null)} onFocus={() => hint.show(m.id)} onBlur={() => hint.show(null)}>{m.name}</a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}

function GroupPanel({ id, route }: { id: GroupId; route: Route }) {
  const t = useT();
  const { GROUP_BY_ID, MUSCLES, EXERCISE_BY_ID } = useContent();
  const g = GROUP_BY_ID[id];
  const muscles = MUSCLES.filter((m) => m.group === id);
  const exercises = [...new Set(muscles.flatMap((m) => m.exercises))].filter((e) => EXERCISE_BY_ID[e]);
  return (
    <article>
      <p className="crumbs"><a href="#/">{t('index.all')}</a></p>
      <h1 id="atlas-title" className="panel__name">{g.name}</h1>
      <p className="panel__lead">{g.tagline}</p>
      <h2>{t('group.exercises')}</h2>
      <ExerciseList ids={exercises} route={route} />
      <h2>{t('group.muscles')}</h2>
      <ul className="rows">
        {muscles.map((m) => (
          <li key={m.id}>
            <a className="row" href={`#/muscle/${m.id}`}>
              <strong>{m.name}</strong>
              <span>{m.motion}</span>
            </a>
          </li>
        ))}
      </ul>
      <h2>{t('group.keys')}</h2>
      <p>{g.overview}</p>
      <ul className="list">{g.keys.map((k) => <li key={k}>{k}</li>)}</ul>
    </article>
  );
}

function MusclePanel({ m, route }: { m: Muscle; route: Route }) {
  const t = useT();
  const { GROUP_BY_ID, MUSCLE_BY_ID, EXERCISE_BY_ID, lang } = useContent();
  const g = GROUP_BY_ID[m.group];
  const [min, max] = m.weeklySets;
  const under = (Object.keys(COVERED_BY) as MuscleId[]).filter((id) => COVERED_BY[id]!.includes(m.id));
  return (
    <article>
      <p className="crumbs">
        <a href="#/">{t('index.all')}</a>
        <a href={`#/group/${g.id}`}>{g.name}</a>
      </p>
      <h1 id="atlas-title" className="panel__name">{m.name}</h1>
      <p className="panel__latin">{lang === 'cs' && m.sub ? `${m.sub}, ` : ''}<span lang="la">{m.latin}</span></p>
      <p className="panel__lead">{m.motion}</p>
      {under.length > 0 && (
        <p className="panel__under">{t('muscle.under')} {under.map((id, i) => <span key={id}>{i > 0 && ', '}<a href={`#/muscle/${id}`}>{MUSCLE_BY_ID[id].name}</a></span>)}</p>
      )}

      <h2>{t('muscle.best')}</h2>
      <ExerciseList ids={m.exercises.filter((e) => EXERCISE_BY_ID[e])} route={route} muscle={m.id} />

      <h2>{t('muscle.train')}</h2>
      <p>{m.howToTrain}</p>
      <ul className="list">{m.tips.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="sets">
        <b>{min === 0 ? t('muscle.setsUpTo', { max }) : t('muscle.setsRange', { min, max })}</b> {t('muscle.setsNote')}
      </p>

      <h2>{t('muscle.mistakes')}</h2>
      <ul className="list">{m.mistakes.map((x) => <li key={x}>{x}</li>)}</ul>

      <h2>{t('muscle.anatomy')}</h2>
      <dl className="facts">
        <div><dt>{t('muscle.where')}</dt><dd>{m.location}</dd></div>
        <div><dt>{t('muscle.origin')}</dt><dd>{m.origin}</dd></div>
        <div><dt>{t('muscle.insertion')}</dt><dd>{m.insertion}</dd></div>
        <div><dt>{t('muscle.does')}</dt><dd><ul>{m.actions.map((a) => <li key={a}>{a}</li>)}</ul></dd></div>
      </dl>
      {m.fact && <p className="note">{m.fact}</p>}
    </article>
  );
}

export function ExerciseList({ ids, route, muscle }: { ids: string[]; route: Route; muscle?: MuscleId }) {
  const t = useT();
  const { EXERCISE_BY_ID } = useContent();
  return (
    <ul className="exercises">
      {ids.map((id) => {
        const e = EXERCISE_BY_ID[id];
        const helps = muscle && !e.primary.includes(muscle);
        return (
          <li key={id}>
            <button type="button" className="exercise" onClick={() => openExercise(id, route)}>
              <img src={`./model/exercises/${id}.webp`} alt="" width={880} height={660} loading="lazy" decoding="async" />
              <strong>{e.name}</strong>
              <span>{t('ex.dose', { sets: e.sets, reps: e.reps })}{helps ? `, ${t('ex.helps')}` : ''}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
