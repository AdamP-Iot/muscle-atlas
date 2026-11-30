import { useEffect, useMemo, useRef, useState } from 'react';
import { bounds, DEFAULT_TEMPO, frame, tempoTotal, timeline, type Phase } from './rig';
import { useLang, useT } from '../i18n';
import { frameToSvg } from './render';
import type { AnimSpec } from './types';
import { useDialogOpen, useReducedMotion } from '../lib/hooks';
import { heat } from '../lib/heat';

interface Props {
  spec: AnimSpec;
  controls?: boolean;
  autoPlay?: boolean;
  className?: string;
  title?: string;
  ratio?: number;
}

export function ExercisePlayer({ spec, controls = false, autoPlay = true, className, title, ratio = 4 / 3 }: Props) {
  const reduced = useReducedMotion();
  const tr = useT();
  const { lang } = useLang();
  const phaseLabel = (p: Phase) => tr(`phase.${p}` as const);
  const box = useMemo(() => bounds(spec, ratio, ratio === 1 ? 14 : 26), [spec, ratio]);
  const tempo = spec.tempo ?? DEFAULT_TEMPO;
  const total = tempoTotal(tempo);
  const g = useRef<SVGGElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const t = useRef(tempo[0] * 0.6);
  const [playing, setPlaying] = useState(autoPlay && !reduced);
  const [visible, setVisible] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [phase, setPhase] = useState<Phase>('lift');
  const [ghost, setGhost] = useState(false);
  const dialogOpen = useDialogOpen();
  const [inDialog, setInDialog] = useState(false);
  const running = playing && visible && (!dialogOpen || inDialog);

  const draw = () => {
    const tl = timeline(tempo, t.current);
    if (g.current) {
      const k = Math.min(1, Math.max(0, (tl.intensity - 0.5) / 0.5));
      g.current.innerHTML = frameToSvg(frame(spec, tl.s, tl.intensity), box);
      g.current.style.setProperty('--glow-a', heat(0.55 + 0.45 * k));
      g.current.style.setProperty('--glow-b', heat(0.5 + 0.28 * k));
    }
    if (bar.current) bar.current.style.transform = `scaleX(${1 - tl.p})`;
    setPhase((p) => (p === tl.phase ? p : tl.phase));
  };

  useEffect(() => {
    t.current = tempo[0] * 0.6;
    draw();
  }, [spec]);

  useEffect(() => {
    setInDialog(!!root.current?.closest('[role="dialog"]'));
    if (!root.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '80px' });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      t.current += (Math.min(64, now - last) / 1000) * speed;
      last = now;
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, speed, spec]);

  const ghosts = useMemo(() => {
    if (!ghost) return '';
    return frameToSvg(frame(spec, 0, 0.3), box) + frameToSvg(frame(spec, 1, 0.3), box);
  }, [ghost, spec, box]);

  const seek = (p: number) => {
    t.current = p * total;
    draw();
  };

  const phases: { k: Phase; w: number }[] = [
    { k: 'lift', w: tempo[0] },
    { k: 'squeeze', w: tempo[1] },
    { k: 'lower', w: tempo[2] },
    { k: 'stretch', w: tempo[3] },
  ];

  return (
    <div ref={root} className={`player ${controls ? 'player--full' : ''} ${className ?? ''}`}>
      <div className="player__stage">
        <svg viewBox={box.join(' ')} role="img" aria-label={tr('player.aria', { name: title ?? '' })}>
          {ghost && <g className="player__ghost" dangerouslySetInnerHTML={{ __html: ghosts }} />}
          <g ref={g} />
        </svg>
        {spec.rig === 'front' && <span className="player__view">{spec.view === 'back' ? tr('player.rear') : tr('player.front')}</span>}
        {spec.rig === 'side' && <span className="player__view">{tr('player.side')}</span>}
      </div>
      {controls && (
        <div className="player__controls">
          <div className="player__phase" aria-live="polite">
            <span className={`dot dot--${phase}`} />
            {phaseLabel(phase)}
          </div>
          <div
            className="player__track"
            role="slider"
            tabIndex={0}
            aria-label={tr('player.position')}
            aria-valuemin={0}
            aria-valuemax={100}
            onPointerDown={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setPlaying(false);
              seek((e.clientX - r.left) / r.width);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                setPlaying(false);
                t.current += (e.key === 'ArrowRight' ? 1 : -1) * total * 0.04;
                draw();
              }
            }}
          >
            {phases.map((p) => (
              <span key={p.k} className={`seg seg--${p.k}`} style={{ flexGrow: p.w }} title={phaseLabel(p.k)} />
            ))}
            <div className="player__progress" ref={bar} />
          </div>
          <div className="player__buttons">
            <button type="button" className="icon-button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? tr('player.pause') : tr('player.play')}>
              {playing ? (
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13l10-6.5Z" fill="currentColor" /></svg>
              )}
            </button>
            <div className="seg-control" role="group" aria-label={tr('player.speed')}>
              {[0.5, 1, 1.5].map((s) => (
                <button key={s} type="button" aria-pressed={speed === s} onClick={() => setSpeed(s)}>
                  {s}×
                </button>
              ))}
            </div>
            <button type="button" className={`chip-toggle ${ghost ? 'is-on' : ''}`} aria-pressed={ghost} onClick={() => setGhost((x) => !x)}>
              {tr('player.rom')}
            </button>
            <span className="player__tempo" title={tr('player.tempoTitle')}>
              {tr('player.tempo')} {tempo.map((x) => x.toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en', { maximumFractionDigits: 1 })).join(' · ')} s
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
