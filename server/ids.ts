import type { GroupId, MuscleId } from '../src/data/types';

export const MUSCLE_IDS = [
  'pec-clavicular', 'pec-sternal', 'serratus', 'delt-front', 'delt-side', 'delt-rear',
  'traps-upper', 'traps-mid', 'rhomboids', 'lats', 'teres-major', 'infraspinatus', 'erectors',
  'biceps', 'brachialis', 'triceps-long', 'triceps-lateral', 'brachioradialis', 'forearm-flexors',
  'forearm-extensors', 'rectus-abdominis', 'obliques', 'quads-rf', 'quads-vasti', 'hamstrings',
  'glute-max', 'abductors', 'adductors', 'gastrocnemius', 'soleus', 'tibialis',
] as const satisfies readonly MuscleId[];

export const GROUP_IDS = ['chest', 'shoulders', 'back', 'biceps', 'triceps', 'forearms', 'core', 'legs'] as const satisfies readonly GroupId[];

export const EXERCISE_IDS = [
  'lat-pulldown', 'pull-up', 'barbell-row', 'cable-row', 'face-pull', 'shrug', 'bayesian-curl',
  'hammer-curl', 'cable-crunch', 'hanging-leg-raise', 'hex-bar-deadlift', 'rdl', 'leg-press', 'leg-extension',
  'leg-curl', 'calf-raise', 'seated-calf-raise', 'tib-raise', 'hip-thrust', 'shoulder-press',
  'lateral-raise', 'rear-delt-fly', 'incline-press', 'db-press', 'machine-fly', 'dips',
  'overhead-extension', 'pushdown', 'woodchop', 'hip-adduction', 'hip-abduction', 'wrist-curl',
  'reverse-wrist-curl',
] as const;
