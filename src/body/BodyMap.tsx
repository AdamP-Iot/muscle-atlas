import { useMemo, useRef, useState } from 'react';
import type { MuscleId, View } from '../data/types';
import { useContent, useT } from '../i18n';
import { DETAIL, SHAPES, SILHOUETTE } from './shapes';

const MIRROR = 'matrix(-1 0 0 1 400 0)';

export type Tone = 'primary' | 'secondary';

export interface BodyMapProps {
  selected?: MuscleId[];
  related?: MuscleId[];
  tones?: Partial<Record<MuscleId, Tone>>;
  heat?: Partial<Record<MuscleId, string>>;
  onSelect?: (id: MuscleId) => void;
  views?: View[];
  compact?: boolean;
  className?: string;
  label?: string;
}

export function BodyMap({ selected = [], related = [], tones, heat, onSelect, views = ['front', 'back'], compact, className, label }: BodyMapProps) {
  const t = useT();
  const { MUSCLE_BY_ID } = useContent();
  const [hover, setHover] = useState<MuscleId | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const sel = useMemo(() => new Set(selected), [selected]);
  const rel = useMemo(() => new Set(related), [related]);
  const interactive = !!onSelect;

  const cls = (m: MuscleId) => {
    const c = ['mus'];
    if (sel.has(m)) c.push('is-sel');
    else if (rel.has(m)) c.push('is-rel');
    if (tones?.[m]) c.push(`is-${tones[m]}`);
    if (hover === m) c.push('is-hover');
    if (heat) c.push('is-heat');
    return c.join(' ');
  };

  const move = (e: React.PointerEvent) => {
    const r = wrap.current?.getBoundingClientRect();
    if (r) setTip({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <div
      ref={wrap}
      className={`bodymap ${compact ? 'bodymap--compact' : ''} ${interactive ? 'bodymap--interactive' : ''} ${className ?? ''}`}
      onPointerLeave={() => {
        setHover(null);
        setTip(null);
      }}
      aria-label={label}
    >
      {views.map((v) => (
        <figure className="bodymap__view" key={v}>
          <svg viewBox="0 0 400 840" role={interactive ? 'group' : 'img'} aria-label={v === 'front' ? t('body.frontAria') : t('body.backAria')}>
            <defs>
              <linearGradient id={`mfill-${v}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" className="mfill-a" />
                <stop offset="1" className="mfill-b" />
              </linearGradient>
            </defs>
            <g className="sil">
              {Object.values(SILHOUETTE).map((d, i) => (
                <g key={i}>
                  <path d={d} />
                  <path d={d} transform={MIRROR} />
                </g>
              ))}
            </g>
            <g className="muscles" style={{ ['--mfill' as string]: `url(#mfill-${v})` }}>
              {SHAPES[v].map((s, i) => {
                const side = s.side ?? 'both';
                const common = {
                  className: cls(s.m),
                  style: heat?.[s.m] ? { fill: heat[s.m] } : undefined,
                  onPointerEnter: interactive ? () => setHover(s.m) : undefined,
                  onPointerMove: interactive ? move : undefined,
                  onClick: interactive ? () => onSelect!(s.m) : undefined,
                };
                const a11y = (label: string) =>
                  interactive
                    ? {
                        role: 'button',
                        tabIndex: 0,
                        'aria-label': label,
                        'aria-pressed': sel.has(s.m),
                        onKeyDown: (e: React.KeyboardEvent) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelect!(s.m);
                          }
                        },
                        onFocus: () => setHover(s.m),
                        onBlur: () => setHover(null),
                      }
                    : {};
                const name = MUSCLE_BY_ID[s.m].name;
                const first = SHAPES[v].findIndex((x) => x.m === s.m) === i;
                return (
                  <g key={i} data-m={s.m}>
                    {side !== 'left' && <path d={s.d} {...common} {...(first ? a11y(name) : {})} />}
                    {side !== 'right' && <path d={s.d} transform={MIRROR} {...common} {...(first && side === 'left' ? a11y(name) : {})} />}
                  </g>
                );
              })}
            </g>
            <g className="detail">
              {DETAIL[v].map((x, i) => (
                <g key={i}>
                  <path d={x.d} />
                  {x.mirror && <path d={x.d} transform={MIRROR} />}
                </g>
              ))}
            </g>
          </svg>
          {!compact && <figcaption>{v === 'front' ? t('body.front') : t('body.back')}</figcaption>}
        </figure>
      ))}
      {interactive && hover && tip && (
        <div className="bodymap__tip" style={{ left: tip.x, top: tip.y }} role="status">
          <strong>{MUSCLE_BY_ID[hover].name}</strong>
          <span lang="la">{MUSCLE_BY_ID[hover].latin}</span>
        </div>
      )}
    </div>
  );
}
