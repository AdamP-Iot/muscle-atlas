import { EXERCISE_BY_ID } from '../data/exercises';
import { MUSCLES } from '../data/muscles';
import type { ProgramDay } from '../data/program';
import type { MuscleId } from '../data/types';

export function weeklyVolume(days: ProgramDay[]): Record<MuscleId, number> {
  const v = Object.fromEntries(MUSCLES.map((m) => [m.id, 0])) as Record<MuscleId, number>;
  for (const d of days)
    for (const it of d.items) {
      const ex = EXERCISE_BY_ID[it.exercise];
      if (!ex) continue;
      for (const m of ex.primary) v[m] += it.sets;
      for (const m of ex.secondary) v[m] += it.sets * 0.5;
    }
  return v;
}
