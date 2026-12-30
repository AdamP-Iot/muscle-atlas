import { useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { MuscleId, View } from '../data/types';
import { useContent, useT } from '../i18n';
import { BOX, PLATES } from './shapes';

export type Tone = 'primary' | 'secondary';

interface Props {
  selected?: MuscleId[];
  tones?: Partial<Record<MuscleId, Tone>>;
  heat?: Partial<Record<MuscleId, string>>;
  onSelect?: (id: MuscleId) => void;
  label?: string;
  captions?: boolean;
}

const VIEWS: View[] = ['front', 'back'];
const BASE = ['outline', 'other', 'bone', 'tendon'];

/** The flat plate, traced from the 3D model. The right half of the back shows the deep layer. */
export function BodyMap({ selected = [], tones, heat, onSelect, label, captions = true }: Props) {
  const t = useT();
  const { MUSCLE_BY_ID } = useContent();
  const [hover, setHover] = useState<MuscleId | null>(null);

  const look = (id: MuscleId) => {
    const c = ['mus'];
    if (selected.includes(id)) c.push('is-primary');
    if (tones?.[id]) c.push(`is-${tones[id]}`);
    if (hover === id) c.push('is-hover');
    return c.join(' ');
  };

  return (
    <div className="plate" role={onSelect ? 'group' : 'img'} aria-label={label}>
      {VIEWS.map((view) => (
        <figure key={view}>
          <svg viewBox={BOX} aria-hidden={onSelect ? undefined : true}>
            {BASE.map((k) => PLATES[view][k] && <path key={k} className={`base base--${k}`} d={PLATES[view][k]} />)}
            {Object.entries(PLATES[view]).filter(([k]) => !BASE.includes(k)).map(([k, d]) => {
              const id = k as MuscleId;
              const act = onSelect && {
                role: 'button',
                tabIndex: 0,
                'aria-label': MUSCLE_BY_ID[id].name,
                'aria-pressed': selected.includes(id),
                onClick: () => onSelect(id),
                onKeyDown: (e: KeyboardEvent) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return;
                  e.preventDefault();
                  onSelect(id);
                },
                onPointerEnter: () => setHover(id),
                onPointerLeave: () => setHover(null),
                onFocus: () => setHover(id),
                onBlur: () => setHover(null),
              };
              const style: CSSProperties | undefined = heat?.[id] ? { fill: heat[id] } : undefined;
              return <path key={id} d={d} className={look(id)} style={style} {...act} />;
            })}
          </svg>
          {captions && <figcaption>{t(view === 'front' ? 'body.front' : 'body.back')}</figcaption>}
        </figure>
      ))}
      {onSelect && <p className="plate__name" aria-hidden="true">{hover ? MUSCLE_BY_ID[hover].name : '\u00a0'}</p>}
    </div>
  );
}
