import { useMemo, useState } from 'react';
import { LoadBody } from '../body3d/LoadBody';
import type { MuscleId } from '../data/types';
import { useContent, useT } from '../i18n';
import { heatScale, volumeHeat } from '../lib/heat';
import { go, openExercise, type Route } from '../lib/router';
import { weeklyVolume } from '../lib/volume';

const SCALE = 20;

export function ProgramSection({ route }: { route: Route }) {
  const t = useT();
  const { PROGRAM, RULES, GROUPS, MUSCLES, EXERCISE_BY_ID, lang } = useContent();
  const [day, setDay] = useState<number | null>(null);
  const top = day === null ? SCALE : 8;
  const volume = useMemo(() => weeklyVolume(day === null ? PROGRAM : [PROGRAM[day]]), [PROGRAM, day]);
  const heat = useMemo(() => {
    const h: Partial<Record<MuscleId, string>> = {};
    for (const m of MUSCLES) h[m.id] = volumeHeat(volume[m.id], top);
    return h;
  }, [volume, top, MUSCLES]);
  const number = (n: number) => n.toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en', { maximumFractionDigits: 1 });

  return (
    <section className="program shell" id="program" aria-labelledby="program-title">
      <header className="head">
        <h2 id="program-title">{t('program.title')}</h2>
        <p>{t('program.sub')}</p>
      </header>

      <div className="week">
        {PROGRAM.map((d) => (
          <section key={d.id} className="day">
            <h3>{d.day}<span>{d.title}</span></h3>
            <ol>
              {d.items.map((it, i) => (
                <li key={i}>
                  <button type="button" onClick={() => openExercise(it.exercise, route)}>
                    <img src={`./model/exercises/${it.exercise}.webp`} alt="" width={880} height={660} loading="lazy" decoding="async" />
                    <span>{EXERCISE_BY_ID[it.exercise].name}{it.alt && <small>{t('program.or')} {EXERCISE_BY_ID[it.alt].name.toLocaleLowerCase(lang)}</small>}</span>
                    <b>{it.sets} × {it.reps.replace('/ side', t('program.perSide'))}</b>
                  </button>
                </li>
              ))}
            </ol>
            <p>{d.cardio}</p>
          </section>
        ))}
      </div>

      <div className="load">
        <div className="load__map">
          <h3>{t('program.load')}</h3>
          <div className="switch" role="group" aria-label={t('program.scope')}>
            <button type="button" aria-pressed={day === null} onClick={() => setDay(null)}>{t('program.week')}</button>
            {PROGRAM.map((d, i) => (
              <button key={d.id} type="button" aria-pressed={day === i} onClick={() => setDay(i)}>{d.day}</button>
            ))}
          </div>
          <LoadBody heat={heat} onSelect={(id) => go(`muscle/${id}`)} />
          <div className="ramp" aria-hidden="true"><i style={{ background: heatScale() }} /><span>{t('program.cold')}</span><span>{t('program.hot')}</span></div>
          <p>{t('program.note')}</p>
        </div>
        <div className="load__table">
          {GROUPS.map((g) => (
            <section key={g.id}>
              <h4>{g.name}</h4>
              {MUSCLES.filter((m) => m.group === g.id).map((m) => (
                <a key={m.id} href={`#/muscle/${m.id}`}>
                  <span>{m.name}</span>
                  <i><i style={{ width: `${(Math.min(volume[m.id], top) / top) * 100}%`, background: volumeHeat(volume[m.id], top) }} /></i>
                  <b>{number(volume[m.id])}</b>
                </a>
              ))}
            </section>
          ))}
        </div>
      </div>

      <dl className="rules">
        {RULES.map((r) => <div key={r.title}><dt>{r.title}</dt><dd>{r.text}</dd></div>)}
      </dl>
    </section>
  );
}
