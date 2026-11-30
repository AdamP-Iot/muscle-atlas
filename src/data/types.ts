import type { AnimSpec } from '../anim/types';

export type View = 'front' | 'back';

export type GroupId = 'chest' | 'shoulders' | 'back' | 'biceps' | 'triceps' | 'forearms' | 'core' | 'legs';

export type MuscleId =
  | 'pec-clavicular' | 'pec-sternal' | 'serratus'
  | 'delt-front' | 'delt-side' | 'delt-rear'
  | 'traps-upper' | 'traps-mid' | 'rhomboids' | 'lats' | 'teres-major' | 'infraspinatus' | 'erectors'
  | 'biceps' | 'brachialis'
  | 'triceps-long' | 'triceps-lateral'
  | 'brachioradialis' | 'forearm-flexors' | 'forearm-extensors'
  | 'rectus-abdominis' | 'obliques'
  | 'quads-rf' | 'quads-vasti' | 'hamstrings' | 'glute-max' | 'abductors' | 'adductors'
  | 'gastrocnemius' | 'soleus' | 'tibialis';

export interface Muscle {
  id: MuscleId;
  name: string;
  latin: string;
  group: GroupId;
  sub?: string;
  location: string;
  origin: string;
  insertion: string;
  actions: string[];
  motion: string;
  howToTrain: string;
  tips: string[];
  mistakes: string[];
  exercises: string[];
  weeklySets: [number, number];
  fact?: string;
}

export interface Group {
  id: GroupId;
  name: string;
  tagline: string;
  overview: string;
  keys: string[];
}

export interface Exercise {
  id: string;
  name: string;
  equipment: string;
  kind: 'compound' | 'isolation';
  primary: MuscleId[];
  secondary: MuscleId[];
  motion: string;
  sets: string;
  reps: string;
  rest: string;
  setup: string[];
  steps: string[];
  cues: string[];
  mistakes: string[];
  why: string;
  anim: AnimSpec;
  video?: string;
}
