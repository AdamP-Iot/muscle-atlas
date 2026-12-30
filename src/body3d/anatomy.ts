import type { MuscleId } from '../data/types';

/** Where the camera stands for each muscle: degrees around the body (0 front, 90 its left side, 180 back) and height. */
export const VIEW: Record<MuscleId, [azimuth: number, elevation: number]> = {
  'pec-clavicular': [12, 6],
  'pec-sternal': [8, 0],
  serratus: [62, 0],
  'delt-front': [28, 8],
  'delt-side': [82, 12],
  'delt-rear': [150, 12],
  'traps-upper': [180, 14],
  'traps-mid': [180, 4],
  rhomboids: [180, 4],
  lats: [172, 0],
  'teres-major': [165, 4],
  infraspinatus: [170, 6],
  erectors: [180, 0],
  biceps: [18, 0],
  brachialis: [52, 0],
  'triceps-long': [172, 0],
  'triceps-lateral': [135, 0],
  brachioradialis: [35, 0],
  'forearm-flexors': [6, 0],
  'forearm-extensors': [176, 0],
  'rectus-abdominis': [6, 0],
  obliques: [48, 0],
  'quads-rf': [8, 0],
  'quads-vasti': [16, 0],
  hamstrings: [180, 0],
  'glute-max': [172, 0],
  abductors: [115, 6],
  adductors: [4, -4],
  gastrocnemius: [180, 0],
  soleus: [168, 0],
  tibialis: [22, 0],
};

/** Muscles that lie on top of the selected one. They turn to glass so the deep one can be seen. */
export const COVERED_BY: Partial<Record<MuscleId, (MuscleId | 'tendon')[]>> = {
  rhomboids: ['traps-mid', 'traps-upper'],
  erectors: ['lats', 'traps-mid', 'rhomboids'],
  infraspinatus: ['traps-mid', 'delt-rear'],
  'teres-major': ['delt-rear', 'lats'],
  serratus: ['lats', 'pec-sternal', 'pec-clavicular'],
  brachialis: ['biceps'],
  'quads-vasti': ['quads-rf'],
  abductors: ['glute-max', 'tendon'],
  adductors: ['quads-rf'],
  hamstrings: ['glute-max'],
  soleus: ['gastrocnemius'],
};

/** The order in which the body is peeled, from the outside in. The first group ends at the deep layer, the second at the bones. */
export const PEEL: string[][] = [
  ['tendon', 'delt-side', 'traps-upper', 'glute-max', 'pec-sternal', 'lats', 'quads-rf', 'obliques', 'biceps', 'gastrocnemius', 'traps-mid',
    'delt-front', 'delt-rear', 'pec-clavicular', 'rectus-abdominis', 'brachioradialis'],
  ['triceps-lateral', 'forearm-extensors', 'tibialis', 'hamstrings', 'quads-vasti', 'infraspinatus', 'serratus', 'forearm-flexors', 'triceps-long',
    'abductors', 'teres-major', 'soleus', 'rhomboids', 'brachialis', 'adductors', 'other', 'erectors'],
];

/** What is gone once the reader reaches the deep layer. */
export const SURFACE: MuscleId[] = [
  'pec-clavicular', 'pec-sternal', 'delt-front', 'delt-side', 'delt-rear', 'traps-upper', 'traps-mid', 'lats',
  'biceps', 'obliques', 'rectus-abdominis', 'quads-rf', 'glute-max', 'gastrocnemius', 'brachioradialis',
];
