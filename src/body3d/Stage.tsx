import { useEffect, useRef, useState } from 'react';
import { BodyMap } from '../body/BodyMap';
import type { MuscleId } from '../data/types';
import { useContent, useT } from '../i18n';
import { useReducedMotion } from '../lib/hooks';
import type { Layer } from './anatomy';
import type { Viewer } from './viewer';

type Status = 'loading' | 'ready' | 'flat';
const LAYERS: Layer[] = ['surface', 'deep', 'bones'];
const SIDES = [['front', 0], ['side', 90], ['back', 180]] as const;

const facing = (a: number) => {
  const x = Math.abs(a);
  return x < 40 ? 'front' : x > 140 ? 'back' : x > 60 && x < 120 ? 'side' : '';
};

export function Stage({ selected, onSelect, onDetails }: { selected: MuscleId[]; onSelect(id: MuscleId): void; onDetails(): void }) {
  const t = useT();
  const { MUSCLE_BY_ID } = useContent();
  const still = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const [status, setStatus] = useState<Status>('loading');
  const [share, setShare] = useState(0);
  const [layer, setLayer] = useState<Layer>('surface');
  const [side, setSide] = useState('front');
  const [tip, setTip] = useState<{ id: MuscleId; x: number; y: number } | null>(null);
  const live = useRef({ selected, layer });
  live.current = { selected, layer };

  useEffect(() => {
    let gone = false;
    const root = document.documentElement;
    const isDark = () => root.dataset.theme === 'dark';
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
          onSelect: (id) => select.current(id),
          onFacing: (a) => setSide(facing(a)),
        });
        if (gone) return v.dispose();
        viewer.current = v;
        v.set(live.current);
        setStatus('ready');
      } catch (e) {
        console.warn('3D view is not available, showing the flat map.', e);
        if (!gone) setStatus('flat');
      }
    })();
    return () => {
      gone = true;
      themes.disconnect();
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [still]);

  const ids = selected.join();
  useEffect(() => { viewer.current?.set({ selected, layer }); }, [ids, layer]);

  const one = selected.length === 1 ? MUSCLE_BY_ID[selected[0]] : undefined;
  return (
    <div className="stage" data-status={status}>
      {status !== 'ready' && (
        <div className="stage__flat">
          <BodyMap selected={selected} onSelect={status === 'flat' ? onSelect : undefined} captions={false} label={t('atlas.mapAria')} />
        </div>
      )}
      {status !== 'flat' && (
        <div className="stage__view">
          <canvas ref={canvas} role="img" aria-label={t('stage.aria')} />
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
          <div className="stage__layers switch" role="group" aria-label={t('stage.layers')}>
            {LAYERS.map((l) => (
              <button key={l} type="button" aria-pressed={layer === l} onClick={() => setLayer(l)}>{t(`stage.${l}`)}</button>
            ))}
          </div>
          <div className="stage__sides switch" role="group" aria-label={t('stage.sides')}>
            {SIDES.map(([name, angle]) => (
              <button key={name} type="button" aria-pressed={side === name} onClick={() => viewer.current?.look(angle)}>{t(`stage.${name}`)}</button>
            ))}
          </div>
          <div className="stage__zoom">
            <button type="button" onClick={() => viewer.current?.zoom(0.72)} aria-label={t('stage.in')}>+</button>
            <button type="button" onClick={() => viewer.current?.zoom(1.39)} aria-label={t('stage.out')}>−</button>
            <button type="button" className="stage__whole" onClick={() => viewer.current?.reset()}>{t('stage.whole')}</button>
          </div>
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
