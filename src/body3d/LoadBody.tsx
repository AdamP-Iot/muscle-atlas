import { useEffect, useRef, useState } from 'react';
import { BodyMap } from '../body/BodyMap';
import type { MuscleId } from '../data/types';
import { useT } from '../i18n';
import { useReducedMotion } from '../lib/hooks';
import type { Viewer } from './viewer';

/** The week as heat on a slowly turning body. Falls back to the flat map. */
export function LoadBody({ heat, onSelect }: { heat: Partial<Record<MuscleId, string>>; onSelect(id: MuscleId): void }) {
  const t = useT();
  const still = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const live = useRef({ heat, onSelect });
  live.current = { heat, onSelect };
  const [status, setStatus] = useState<'waiting' | 'ready' | 'flat'>('waiting');

  useEffect(() => {
    let gone = false;
    const root = document.documentElement;
    const themes = new MutationObserver(() => viewer.current?.theme(root.dataset.theme !== 'light'));
    themes.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      try {
        const { createViewer } = await import('./viewer');
        if (gone || !canvas.current) return;
        const v = await createViewer({
          canvas: canvas.current, url: new URL('model/body.glb', document.baseURI).href, still, spin: true,
          dark: root.dataset.theme !== 'light', onSelect: (id) => id && live.current.onSelect(id),
        });
        if (gone) return v.dispose();
        viewer.current = v;
        v.set({ selected: [], heat: live.current.heat });
        setStatus('ready');
      } catch { if (!gone) setStatus('flat'); }
    }, { rootMargin: '500px' });
    near.observe(canvas.current!);
    return () => { gone = true; near.disconnect(); themes.disconnect(); viewer.current?.dispose(); viewer.current = null; };
  }, [still]);

  const key = JSON.stringify(heat);
  useEffect(() => { viewer.current?.set({ selected: [], heat: live.current.heat }); }, [key]);

  if (status === 'flat') return <BodyMap heat={heat} onSelect={onSelect} label={t('program.heatAria')} />;
  return <div className="heat-body" data-status={status}><canvas ref={canvas} role="img" aria-label={t('program.body')} /></div>;
}
