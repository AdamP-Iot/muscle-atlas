import type { MuscleId } from './types';

export interface ProgramItem {
  exercise: string;
  sets: number;
  reps: string;
  alt?: string;
}
export interface ProgramDay {
  id: string;
  day: string;
  title: string;
  focus: MuscleId[];
  items: ProgramItem[];
  cardio: string;
}

export const PROGRAM: ProgramDay[] = [
  {
    id: 'day1',
    day: 'Monday',
    title: 'Back & Biceps',
    focus: ['lats', 'teres-major', 'rhomboids', 'traps-mid', 'traps-upper', 'delt-rear', 'infraspinatus', 'biceps', 'brachialis', 'brachioradialis', 'rectus-abdominis'],
    items: [
      { exercise: 'lat-pulldown', sets: 4, reps: '8–12', alt: 'pull-up' },
      { exercise: 'barbell-row', sets: 3, reps: '6–10' },
      { exercise: 'cable-row', sets: 3, reps: '10–12' },
      { exercise: 'face-pull', sets: 3, reps: '12–20' },
      { exercise: 'shrug', sets: 2, reps: '10–15' },
      { exercise: 'bayesian-curl', sets: 3, reps: '10–12' },
      { exercise: 'hammer-curl', sets: 3, reps: '10–12' },
      { exercise: 'cable-crunch', sets: 3, reps: '10–15' },
      { exercise: 'hanging-leg-raise', sets: 3, reps: '10–15' },
    ],
    cardio: 'Incline treadmill walk, 12 %, 20 min',
  },
  {
    id: 'day2',
    day: 'Wednesday',
    title: 'Legs & Shoulders',
    focus: ['quads-rf', 'quads-vasti', 'hamstrings', 'glute-max', 'adductors', 'erectors', 'gastrocnemius', 'soleus', 'delt-front', 'delt-side'],
    items: [
      { exercise: 'hex-bar-deadlift', sets: 3, reps: '6–8' },
      { exercise: 'leg-press', sets: 3, reps: '8–12' },
      { exercise: 'rdl', sets: 3, reps: '8–10' },
      { exercise: 'leg-extension', sets: 4, reps: '10–15' },
      { exercise: 'leg-curl', sets: 4, reps: '10–15' },
      { exercise: 'calf-raise', sets: 4, reps: '8–15' },
      { exercise: 'shoulder-press', sets: 3, reps: '8–12' },
      { exercise: 'lateral-raise', sets: 3, reps: '12–20' },
    ],
    cardio: 'Recovery: walk or easy cycling optional',
  },
  {
    id: 'day3',
    day: 'Friday',
    title: 'Chest & Triceps',
    focus: ['pec-clavicular', 'pec-sternal', 'delt-front', 'delt-side', 'triceps-long', 'triceps-lateral', 'delt-rear', 'rectus-abdominis', 'obliques'],
    items: [
      { exercise: 'incline-press', sets: 4, reps: '6–10' },
      { exercise: 'db-press', sets: 3, reps: '8–12' },
      { exercise: 'machine-fly', sets: 3, reps: '10–15' },
      { exercise: 'dips', sets: 2, reps: 'max' },
      { exercise: 'overhead-extension', sets: 4, reps: '10–12' },
      { exercise: 'pushdown', sets: 2, reps: '10–15' },
      { exercise: 'lateral-raise', sets: 4, reps: '12–20' },
      { exercise: 'rear-delt-fly', sets: 3, reps: '12–20' },
      { exercise: 'cable-crunch', sets: 3, reps: '10–15' },
    ],
    cardio: 'Swimming, at least 6 h after lifting or on another day',
  },
];

export const RULES = [
  { title: 'Warm up', text: '1–2 light sets before the first exercise for each muscle.' },
  { title: 'Effort', text: 'Stop 1–2 reps before failure on compound lifts. The last set of an isolation exercise can go to failure.' },
  { title: 'Progression', text: 'When all sets hit the top of the rep range, add weight next time.' },
  { title: 'Rest', text: '2–3 min on compounds, about 1.5 min on isolation exercises.' },
  { title: 'Deload', text: 'When progress stalls or you feel worn down, usually every 6–8 weeks: same days, half the sets.' },
  { title: 'Fuel', text: 'Protein 1.6–2.2 g/kg daily, 7–9 h sleep, small surplus (+200–300 kcal) to grow.' },
];
