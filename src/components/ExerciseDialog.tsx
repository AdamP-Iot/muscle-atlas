import { useEffect, useMemo, useRef, useState } from 'react';
import { ExercisePlayer } from '../anim/ExercisePlayer';
import { BodyMap, type Tone } from '../body/BodyMap';
import type { MuscleId } from '../data/types';
import { VIDEOS } from '../data/videos';
import { useContent, useT } from '../i18n';
import { closeExercise, type Route } from '../lib/router';
import { useScrollLock } from '../lib/hooks';
import { CloseIcon, PlayIcon } from './Icons';

export function ExerciseDialog({ id, route }: { id: string; route: Route }) {
  const t = useT();
  const { EXERCISE_BY_ID, MUSCLE_BY_ID } = useContent();
  const e = EXERCISE_BY_ID[id];
  const dialog = useRef<HTMLDialogElement>(null);
  const [plan, setPlan] = useState(false);
  useScrollLock(!!e);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const opener = document.activeElement as HTMLElement | null;
    el.showModal();
    return () => {
      el.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => { dialog.current?.scrollTo(0, 0); }, [id]);

  const tones = useMemo(() => {
    const out: Partial<Record<MuscleId, Tone>> = {};
    e?.secondary.forEach((m) => (out[m] = 'secondary'));
    e?.primary.forEach((m) => (out[m] = 'primary'));
    return out;
  }, [e]);

  if (!e) return null;
  const muscles = (list: MuscleId[]) => (
    <ul>{list.map((m) => <li key={m}><a href={`#/muscle/${m}`}>{MUSCLE_BY_ID[m].name}</a></li>)}</ul>
  );

  return (
    <dialog
      className="sheet"
      ref={dialog}
      aria-labelledby="ex-title"
      onCancel={(ev) => { ev.preventDefault(); closeExercise(route); }}
      onClick={(ev) => ev.target === ev.currentTarget && closeExercise(route)}
    >
      <div className="sheet__in">
        <header className="sheet__head">
          <div>
            <h2 id="ex-title">{e.name}</h2>
            <p>{e.equipment}, {e.kind === 'compound' ? t('ex.compound') : t('ex.isolation')}</p>
          </div>
          <button type="button" className="icon-button" onClick={() => closeExercise(route)} aria-label={t('ex.close')}><CloseIcon /></button>
        </header>

        <Video key={id} id={id} name={e.name} />

        <div className="sheet__cols">
          <div>
            <dl className="dose">
              <div><dt>{t('ex.sets')}</dt><dd>{e.sets}</dd></div>
              <div><dt>{t('ex.reps')}</dt><dd>{e.reps}</dd></div>
              <div><dt>{t('ex.rest')}</dt><dd>{e.rest}</dd></div>
            </dl>
            <h3>{t('ex.setup')}</h3>
            <ul className="list">{e.setup.map((s) => <li key={s}>{s}</li>)}</ul>
            <h3>{t('ex.execution')}</h3>
            <ol className="list list--steps">{e.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <h3>{t('ex.cues')}</h3>
            <ul className="list">{e.cues.map((s) => <li key={s}>{s}</li>)}</ul>
            <h3>{t('ex.avoid')}</h3>
            <ul className="list">{e.mistakes.map((s) => <li key={s}>{s}</li>)}</ul>
            <h3>{t('ex.why')}</h3>
            <p>{e.why}</p>
          </div>
          <aside className="worked">
            <BodyMap tones={tones} label={t('ex.worked')} />
            <div className="worked__names">
              <div className="worked__main"><h3>{t('ex.targets')}</h3>{muscles(e.primary)}</div>
              {e.secondary.length > 0 && <div className="worked__help"><h3>{t('ex.assists')}</h3>{muscles(e.secondary)}</div>}
            </div>
            <p>{e.motion}</p>
            <details className="scheme" onToggle={(ev) => setPlan(ev.currentTarget.open)}>
              <summary>{t('ex.scheme')}</summary>
              {plan && <ExercisePlayer spec={e.anim} controls title={e.name} />}
            </details>
          </aside>
        </div>
      </div>
    </dialog>
  );
}

/** Nothing is requested from YouTube until the reader presses play. */
function Video({ id, name }: { id: string; name: string }) {
  const t = useT();
  const [playing, setPlaying] = useState(false);
  const v = VIDEOS[id];
  if (!v) return null;
  if (playing) {
    return (
      <div className="video">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`}
          title={v.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }
  return (
    <div className="video">
      <button type="button" className="video__play" aria-label={t('video.of', { name })} onClick={() => setPlaying(true)}>
        <img src={`./model/exercises/${id}.webp`} alt="" width={880} height={660} />
        <span className="video__label"><PlayIcon size={22} />{t('video.play')}</span>
      </button>
      <p className="video__note">{t('video.note', { channel: v.channel })}</p>
    </div>
  );
}
