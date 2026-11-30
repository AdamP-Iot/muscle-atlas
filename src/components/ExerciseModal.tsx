import { useEffect, useMemo, useRef } from 'react';
import { ExercisePlayer } from '../anim/ExercisePlayer';
import { BodyMap, type Tone } from '../body/BodyMap';
import { EXERCISE_BY_ID as EXERCISE_EN } from '../data/exercises';
import type { MuscleId } from '../data/types';
import { closeExercise, go, type Route } from '../lib/router';
import { useScrollLock } from '../lib/hooks';
import { useContent, useT } from '../i18n';
import { CloseIcon, PlayIcon } from './Icons';

export function ExerciseModal({ id, route }: { id: string; route: Route }) {
  const t = useT();
  const { EXERCISE_BY_ID, MUSCLE_BY_ID, lang } = useContent();
  const e = EXERCISE_BY_ID[id];
  const dlg = useRef<HTMLDivElement>(null);
  useScrollLock(!!e);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    dlg.current?.focus();
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') closeExercise(route);
    };
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [id, route]);

  const tones = useMemo(() => {
    if (!e) return {};
    const out: Partial<Record<MuscleId, Tone>> = {};
    e.secondary.forEach((m) => (out[m] = 'secondary'));
    e.primary.forEach((m) => (out[m] = 'primary'));
    return out;
  }, [e]);

  if (!e) return null;

  const query = lang === 'cs' ? `${EXERCISE_EN[id].name} ${e.name}` : t('ex.youtubeQuery', { name: e.name });
  const youtube = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

  return (
    <div className="modal" role="presentation" onClick={(ev) => ev.target === ev.currentTarget && closeExercise(route)}>
      <div className="modal__sheet" role="dialog" aria-modal="true" aria-labelledby="ex-title" tabIndex={-1} ref={dlg}>
        <header className="modal__head">
          <div>
            <p className="label">
              {e.kind === 'compound' ? t('ex.compound') : t('ex.isolation')} · {e.equipment}
            </p>
            <h2 id="ex-title">{e.name}</h2>
          </div>
          <button type="button" className="icon-button" onClick={() => closeExercise(route)} aria-label={t('ex.close')}>
            <CloseIcon />
          </button>
        </header>

        <div className="modal__grid">
          <div className="modal__media">
            <div className="media-stage">
              <ExercisePlayer spec={e.anim} controls title={e.name} />
            </div>
            <div className="legend">
              <span><i className="sw sw--pri" /> {t('ex.primary')}</span>
              <span><i className="sw sw--sec" /> {t('ex.assisting')}</span>
            </div>
            {e.video ? (
              <div className="video">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${e.video}`}
                  title={e.name}
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <a className="button button-quiet button-block" href={youtube} target="_blank" rel="noopener noreferrer">
                <PlayIcon /> {t('ex.youtube')}
              </a>
            )}
          </div>

          <div className="modal__info">
            <dl className="prescription">
              <div><dt>{t('ex.sets')}</dt><dd>{e.sets}</dd></div>
              <div><dt>{t('ex.reps')}</dt><dd>{e.reps}</dd></div>
              <div><dt>{t('ex.rest')}</dt><dd>{e.rest}</dd></div>
            </dl>

            <div className="motion-card">
              <p className="label">{t('ex.joint')}</p>
              <p>{e.motion}</p>
            </div>

            <div className="worked">
              <BodyMap compact tones={tones} label={t('ex.worked')} />
              <div className="worked__list">
                <h4 className="panel__h">{t('ex.targets')}</h4>
                <div className="chip-row">
                  {e.primary.map((m) => (
                    <button key={m} type="button" className="chip chip--pri" onClick={() => go(`muscle/${m}`)}>
                      {MUSCLE_BY_ID[m].name}
                    </button>
                  ))}
                </div>
                {e.secondary.length > 0 && (
                  <>
                    <h4 className="panel__h">{t('ex.assists')}</h4>
                    <div className="chip-row">
                      {e.secondary.map((m) => (
                        <button key={m} type="button" className="chip chip--sec" onClick={() => go(`muscle/${m}`)}>
                          {MUSCLE_BY_ID[m].name}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            <h4 className="panel__h">{t('ex.setup')}</h4>
            <ul className="keys">{e.setup.map((s) => <li key={s}>{s}</li>)}</ul>

            <h4 className="panel__h">{t('ex.execution')}</h4>
            <ol className="numbered">{e.steps.map((s) => <li key={s}>{s}</li>)}</ol>

            <div className="split">
              <div>
                <h4 className="panel__h">{t('ex.cues')}</h4>
                <ul className="ticks">{e.cues.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
              <div>
                <h4 className="panel__h">{t('ex.avoid')}</h4>
                <ul className="crosses">{e.mistakes.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
            </div>

            <aside className="fact">
              <span className="label">{t('ex.why')}</span>
              <p>{e.why}</p>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
