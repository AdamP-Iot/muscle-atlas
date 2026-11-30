import type { Group, GroupId, MuscleId } from './types';
import { MUSCLES } from './muscles';

export const GROUPS: Group[] = [
  {
    id: 'chest',
    name: 'Chest',
    tagline: 'Push and hug: bring the arms across the body.',
    overview:
      'The pectoralis major is a fan: its upper (clavicular) fibres run up toward the shoulder, the lower (sternal) fibres run across. Change the pressing angle and you change which fibres line up with the load. Combine one incline press, one flat press and one fly that gives a deep stretch.',
    keys: ['Incline press for the upper chest', 'Flat dumbbells or machine for the mid/lower chest', 'Flyes for a loaded stretch', 'Shoulder blades back and down on every rep'],
  },
  {
    id: 'shoulders',
    name: 'Shoulders',
    tagline: 'Three heads, three directions.',
    overview:
      'The deltoid has three heads that move the arm forward (front), out to the side (side) and backward (rear). Pressing already trains the front head, so most people need direct work only for the side and rear heads: lateral raises and reverse flyes, ideally twice a week.',
    keys: ['Side delts: lateral raises 2× per week', 'Rear delts: reverse flyes and face pulls', 'Front delts: covered by pressing', 'Light weights, strict form, 12–20 reps'],
  },
  {
    id: 'back',
    name: 'Back',
    tagline: 'Pull vertically for width, horizontally for thickness.',
    overview:
      'The lats and teres major move the arm down and back: they give width. The traps, rhomboids and rear delts move the shoulder blades: they give thickness. Train one vertical pull (pull-ups / pulldowns) and one or two rows, letting the shoulder blades move freely through the full range.',
    keys: ['Vertical pull: elbows to the hips', 'Rows: shoulder blades forward in the stretch, back at the top', 'Face pulls for rear delts and rotator cuff', 'Brace the core so the spinal erectors keep the back neutral'],
  },
  {
    id: 'biceps',
    name: 'Biceps',
    tagline: 'Flex the elbow, turn the palm up.',
    overview:
      'The biceps bends the elbow and supinates the forearm; its long head also crosses the shoulder. The brachialis underneath bends the elbow in any grip. Combine a supinated curl in a stretched position (Bayesian or incline curl) with a neutral-grip hammer curl.',
    keys: ['Stretched-position curls for the long head', 'Hammer curls for brachialis and brachioradialis', 'Elbows still, slow eccentric', 'Back training adds indirect volume'],
  },
  {
    id: 'triceps',
    name: 'Triceps',
    tagline: 'Two-thirds of your arm.',
    overview:
      'The triceps makes up about two-thirds of upper-arm mass. The long head crosses the shoulder and is stretched only when the arm is overhead, so include an overhead extension. Pushdowns and pressing cover the lateral and medial heads.',
    keys: ['Overhead extension first (long head, stretch)', 'Pushdowns for the lateral head', 'Pressing gives indirect work', 'Full lockout every rep'],
  },
  {
    id: 'forearms',
    name: 'Forearms',
    tagline: 'Grip, wrist and the elbow flexor nobody talks about.',
    overview:
      'Forearms get a lot of work from heavy pulling and holding. The brachioradialis is trained by hammer curls; wrist flexors and extensors can be added with light, high-rep wrist curls if grip or size is lagging.',
    keys: ['Hammer curls for brachioradialis', 'Wrist curls and reverse wrist curls, 15–25 reps', 'Deadlift without straps when possible'],
  },
  {
    id: 'core',
    name: 'Abs & core',
    tagline: 'Flex, rotate and resist.',
    overview:
      'The rectus abdominis flexes the spine; the obliques rotate and side-bend it. Train them with load and progression like any other muscle: weighted crunches, leg raises with a pelvic curl and woodchops. Whether you can see them depends on body fat, which comes from diet.',
    keys: ['Loaded spinal flexion (cable crunch)', 'Leg raises: curl the pelvis up', 'Rotation for the obliques', 'Abs are made in the gym, revealed in the kitchen'],
  },
  {
    id: 'legs',
    name: 'Legs & glutes',
    tagline: 'Knee extensors, hip extensors and calves.',
    overview:
      'Legs have four jobs: extend the knee (quads), extend the hip (glutes, hamstrings, adductor magnus), flex the knee (hamstrings) and point the foot (calves). A squat or hex-bar pattern plus an RDL covers most of it; leg extensions and seated leg curls fill the gaps the compounds leave.',
    keys: ['Squat / hex-bar for quads, glutes and adductors', 'RDL + seated leg curl for both hamstring functions', 'Leg extension for the rectus femoris', 'Calves: pause in the stretch'],
  },
];

export const GROUP_BY_ID = Object.fromEntries(GROUPS.map((g) => [g.id, g])) as Record<GroupId, Group>;

export const musclesInGroup = (id: GroupId): MuscleId[] => MUSCLES.filter((m) => m.group === id).map((m) => m.id);
