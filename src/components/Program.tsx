import { useMemo, useState } from 'react';
import { BodyMap } from '../body/BodyMap';
import type { MuscleId } from '../data/types';
import { go, openExercise, type Route } from '../lib/router';
import { weeklyVolume } from '../lib/volume';
import { heatScale, VOLUME_FLOOR, volumeHeat } from '../lib/heat';
import { useContent, useT } from '../i18n';
import { ArrowIcon } from './Icons';

export function ProgramSection({ route }: { route: Route }) {
  const t = useT();
  const { PROGRAM, RULES, GROUPS, MUSCLES, MUSCLE_BY_ID, EXERCISE_BY_ID, lang } = useContent();
  const [day, setDay] = useState(0);
  const [mode, setMode] = useState<'week' | 'day'>('week');
  const d = PROGRAM[day];

  const weekly = useMemo(() => weeklyVolume(PROGRAM), [PROGRAM]);
  const volume = useMemo(() => (mode === 'week' ? weekly : weeklyVolume([d])), [mode, d, weekly]);
  const top = mode === 'week' ? 20 : 8;
  const heat = useMemo(() => {
    const h: Partial<Record<MuscleId, string>> = {};
    for (const m of MUSCLES) {
      const c = volumeHeat(volume[m.id], top);
      if (c) h[m.id] = c;
    }
    return h;
  }, [volume, top, MUSCLES]);

  return (
    <section className="program shell" id="program" aria-labelledby="program-title">
      <div className="section-line">
        <h2 id="program-title">{t('program.title')}</h2>
        <p className="section-sub">{t('program.sub')}</p>
      </div>

      <div className="tabs" role="tablist" aria-label={t('program.daysAria')}>
        {PROGRAM.map((p, i) => (
          <button
            key={p.id}
            role="tab"
            type="button"
            aria-selected={day === i}
            className={`tab ${day === i ? 'is-active' : ''}`}
            onClick={() => {
              setDay(i);
              setMode('day');
            }}
          >
            <small>
              {t('program.day')} {i + 1} · {p.day}
            </small>
            <span>{p.title}</span>
          </button>
        ))}
      </div>

      <div className="program__grid">
        <div className="day-card" role="tabpanel">
          <header>
            <p className="label">{d.day}</p>
            <h3>{d.title}</h3>
          </header>
          <ol className="day-list">
            {d.items.map((it, i) => {
              const e = EXERCISE_BY_ID[it.exercise];
              return (
                <li key={i}>
                  <button type="button" className="day-row" onClick={() => openExercise(e.id, route)}>
                    <span className="day-row__n">{String(i + 1).padStart(2, '0')}</span>
                    <span className="day-row__main">
                      <strong>{e.name}</strong>
                      <small>
                        {e.primary.map((m) => MUSCLE_BY_ID[m].name).join(', ')}
                        {it.alt && ` · ${t('program.or')} ${EXERCISE_BY_ID[it.alt].name}`}
                      </small>
                    </span>
                    <span className="day-row__sets">
                      {it.sets} × {it.reps.replace('/ side', t('program.perSide'))}
                    </span>
                    <ArrowIcon size={16} />
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="cardio">
            <b>{t('program.cardio')}</b> {d.cardio}
          </p>
        </div>

        <div className="volume">
          <div className="volume__head">
            <div>
              <p className="label">{t('program.heatKicker')}</p>
              <h3>{mode === 'week' ? t('program.heatWeek') : t('program.heatDay', { day: d.day })}</h3>
            </div>
            <div className="seg-control" role="group" aria-label={t('program.scope')}>
              <button type="button" aria-pressed={mode === 'week'} onClick={() => setMode('week')}>{t('program.week')}</button>
              <button type="button" aria-pressed={mode === 'day'} onClick={() => setMode('day')}>{t('program.day')} {day + 1}</button>
            </div>
          </div>
          <BodyMap heat={heat} onSelect={(id) => go(`muscle/${id}`)} compact label={t('program.heatAria')} />
          <div className="heat-legend">
            <span className="heat-legend__bar" style={{ background: heatScale(VOLUME_FLOOR, 1) }} aria-hidden="true" />
            <span className="heat-legend__ticks" aria-hidden="true">
              <span>1</span>
              <span>{top / 2}</span>
              <span>{top}+</span>
            </span>
            <p>{mode === 'week' ? t('program.scaleWeek') : t('program.scaleDay')}</p>
          </div>
          <p className="muted small">{t('program.note')}</p>
        </div>
      </div>

      <details className="volume-table">
        <summary>{t('program.table')}</summary>
        <div className="vt">
          {GROUPS.map((g) => (
            <div className="vt__group" key={g.id}>
              <h4>{g.name}</h4>
              {MUSCLES.filter((m) => m.group === g.id).map((m) => {
                const v = weekly[m.id];
                return (
                  <button type="button" className="vt__row" key={m.id} onClick={() => go(`muscle/${m.id}`)}>
                    <span>{m.name}</span>
                    <span className="vt__bar">
                      <span className="vt__band" style={{ left: `${(m.weeklySets[0] / 24) * 100}%`, width: `${((m.weeklySets[1] - m.weeklySets[0]) / 24) * 100}%` }} />
                      <span className="vt__fill" style={{ width: `${(Math.min(v, 24) / 24) * 100}%`, background: volumeHeat(v, 20) }} />
                    </span>
                    <b>{v.toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en', { maximumFractionDigits: 1 })}</b>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </details>

      <div className="rules">
        {RULES.map((r) => (
          <div className="rule" key={r.title}>
            <h4>{r.title}</h4>
            <p>{r.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
