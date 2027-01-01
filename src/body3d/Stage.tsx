import { useEffect, useRef, useState } from 'react';
import { BodyMap } from '../body/BodyMap';
import type { MuscleId } from '../data/types';
import { useContent, useT } from '../i18n';
import { useMedia, useReducedMotion } from '../lib/hooks';
import type { Tone, Viewer } from './viewer';

type Status = 'loading' | 'ready' | 'flat';
const LAYERS = [['surface', 0], ['deep', .5], ['bones', 1]] as const;
const SIDES = [['front', 0], ['side', 90], ['back', 180]] as const;

const facing = (a: number) => {
  const x = Math.abs(a);
  return x < 40 ? 'front' : x > 140 ? 'back' : x > 60 && x < 120 ? 'side' : '';
};

/** Lets a link in the list light up its muscle on the body. */
export const hint = { show: (_: MuscleId | null) => {} };

export function Stage({ selected, tones, onSelect, onDetails }: {
  selected: MuscleId[];
  /** The muscles an open exercise works. */
  tones?: Partial<Record<MuscleId, Tone>>;
  /** Null: nothing, the whole body again. */
  onSelect(id: MuscleId | null): void;
  onDetails(): void;
}) {
  const t = useT();
  const { MUSCLE_BY_ID } = useContent();
  const still = useReducedMotion();
  const wide = useMedia('(min-width: 60rem)');
  const fine = useMedia('(pointer: fine)');
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const line = useRef<SVGLineElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const [status, setStatus] = useState<Status>('loading');
  const [share, setShare] = useState(0);
  const [peel, setPeel] = useState(0);
  const [side, setSide] = useState('front');
  const [whole, setWhole] = useState(true);
  const [help, setHelp] = useState(true);
  const [tip, setTip] = useState<{ id: MuscleId; x: number; y: number } | null>(null);
  const state = { selected: tones ? [] : selected, tones, peel: tones ? 0 : peel, room: wide ? (tones ? .4 : .58) : 1 };
  const live = useRef(state);
  live.current = state;

  useEffect(() => {
    let gone = false;
    const root = document.documentElement;
    const isDark = () => root.dataset.theme !== 'light';
    const themes = new MutationObserver(() => viewer.current?.theme(isDark()));
    themes.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    void (async () => {
      try {
        const { createViewer } = await import('./viewer');
        if (gone || !canvas.current) return;
        const v = await createViewer({
          canvas: canvas.current,
          url: new URL('model/body.glb', document.baseURI).href,
          still,
          dark: isDark(),
          onProgress: (n) => !gone && setShare(n),
          onHover: (id, x, y) => setTip(id && { id, x, y }),
          onSelect: (id) => {
            setHelp(false);
            if (!id && !live.current.selected.length) viewer.current?.reset();
            select.current(id);
          },
          onTouched: () => setHelp(false),
          onWhole: setWhole,
          onFacing: (a) => setSide(facing(a)),
          onAnchor: (x, y, on) => {
            const box = label.current;
            if (!box || !line.current) return;
            const h = canvas.current!.clientHeight, w = canvas.current!.clientWidth * (live.current.room ?? 1);
            const left = Math.max(20, Math.min(w * .08, 90)), top = Math.max(150, Math.min(h * .27, y - 70));
            box.style.transform = `translate(${left}px, ${top}px)`;
            // From the side of the label, or from under it when the muscle lies below.
            const right = left + box.offsetWidth + 10;
            const below = x < right + 20;
            line.current.setAttribute('x1', String(below ? Math.max(left + 14, Math.min(x, right - 24)) : right));
            line.current.setAttribute('y1', String(below ? top + box.offsetHeight + 8 : top + 26));
            line.current.setAttribute('x2', String(x));
            line.current.setAttribute('y2', String(y));
            box.parentElement!.dataset.on = String(on);
          },
        });
        if (gone) return v.dispose();
        viewer.current = v;
        hint.show = (id) => v.hover(id);
        v.set(live.current);
        setStatus('ready');
      } catch (e) {
        console.warn('3D view is not available, showing the flat map.', e);
        if (!gone) setStatus('flat');
      }
    })();
    return () => {
      gone = true;
      hint.show = () => {};
      themes.disconnect();
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [still]);

  const key = JSON.stringify(state);
  useEffect(() => { viewer.current?.set(live.current); }, [key]);

  const one = !tones && selected.length === 1 ? MUSCLE_BY_ID[selected[0]] : undefined;
  return (
    <div className="stage" data-status={status} data-lit={tones ? '' : undefined}>
      {status !== 'ready' && (
        <div className="stage__flat">
          <BodyMap selected={selected} onSelect={status === 'flat' ? onSelect : undefined} captions={false} label={t('atlas.mapAria')} />
        </div>
      )}
      {status !== 'flat' && (
        <div className="stage__view">
          <canvas ref={canvas} tabIndex={0} role="application" aria-label={t('stage.aria')} />
        </div>
      )}
      {status === 'loading' && (
        <p className="stage__load" role="status">
          {t('stage.loading')}
          <span style={{ transform: `scaleX(${share})` }} />
        </p>
      )}
      {status === 'ready' && (
        <>
          {one && (
            <div className="callout" aria-hidden="true">
              <svg><line ref={line} /></svg>
              <p ref={label}><strong>{one.name}</strong><span>{one.latin}</span></p>
            </div>
          )}
          <div className="stage__layers">
            <div className="switch" role="group" aria-label={t('stage.layers')}>
              {LAYERS.map(([name, at]) => (
                <button key={name} type="button" aria-pressed={peel === at} onClick={() => setPeel(at)}>{t(`stage.${name}`)}</button>
              ))}
            </div>
            <input className="stage__peel" type="range" min={0} max={100} value={Math.round(peel * 100)} aria-label={t('stage.peel')} onChange={(e) => setPeel(Number(e.target.value) / 100)} style={{ '--at': `${peel * 100}%` } as React.CSSProperties} />
          </div>
          <div className="stage__move">
            <div className="switch" role="group" aria-label={t('stage.sides')}>
              {SIDES.map(([name, angle]) => (
                <button key={name} type="button" aria-pressed={side === name} onClick={() => viewer.current?.look(angle)}>{t(`stage.${name}`)}</button>
              ))}
            </div>
            <div className="switch" role="group" aria-label={t('stage.size')}>
              <button type="button" onClick={() => viewer.current?.zoom(1.39)} disabled={whole} aria-label={t('stage.out')}>−</button>
              <button type="button" onClick={() => viewer.current?.zoom(0.72)} aria-label={t('stage.in')}>+</button>
            </div>
          </div>
          {!whole && <button type="button" className="stage__whole" onClick={() => viewer.current?.reset()}>{t('stage.whole')}</button>}
          {help && !tones && !selected.length && <p className="stage__help">{t(fine ? 'stage.helpMouse' : 'stage.helpTouch')}</p>}
          {tones && <p className="stage__note">{t('stage.load')}</p>}
          {tip && !selected.includes(tip.id) && (
            <p className="stage__tip" style={{ left: tip.x, top: tip.y }}>{MUSCLE_BY_ID[tip.id].name}</p>
          )}
        </>
      )}
      {one && (
        <button type="button" className="stage__more" onClick={onDetails}>
          <strong>{one.name}</strong>
          <span>{t('stage.more')}</span>
        </button>
      )}
    </div>
  );
}
