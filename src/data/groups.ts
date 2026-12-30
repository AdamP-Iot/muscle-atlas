import type { Group, GroupId, MuscleId } from './types';
import { MUSCLES } from './muscles';

export const GROUPS: Group[] = [
  {
    id: 'chest',
    name: 'Chest',
    tagline: 'The chest pulls the upper arm forward and across the body.',
    overview:
      'The pectoralis major is fan-shaped: its upper (clavicular) fibres run up toward the shoulder, the lower (sternal) fibres run across. The pressing angle decides which of them get more of the load. One incline press, one flat press and one fly cover the whole muscle.',
    keys: ['Incline press for the upper chest', 'Flat dumbbells or machine for the mid and lower chest', 'Flyes into a deep stretch', 'Shoulder blades back and down on every rep'],
  },
  {
    id: 'shoulders',
    name: 'Shoulders',
    tagline: 'The front, side and rear parts of the deltoid each move the arm in a different direction.',
    overview:
      'The front head lifts the arm forward, the side head lifts it out to the side and the rear head pulls it back. Presses already train the front head, so most people only need to add work for the side and rear: lateral raises and reverse flyes.',
    keys: ['Side delts: lateral raises', 'Rear delts: reverse flyes and face pulls', 'Front delts: already covered by presses', 'A weight you can lift cleanly for 12–20 reps'],
  },
  {
    id: 'back',
    name: 'Back',
    tagline: 'The lats pull the arm down, the traps and rhomboids pull the shoulder blades back.',
    overview:
      'The lats and teres major pull the arm down and back and make the back wide. The traps and rhomboids move the shoulder blades and the rear delts pull the upper arm back; together they make it thick. Do one vertical pull (pull-ups or pulldowns) and one or two rows, and let the shoulder blades move through the full range.',
    keys: ['Vertical pull: elbows toward the hips', 'Rows: shoulder blades forward in the stretch, back at the end', 'Face pulls for the rear delts and rotator cuff', 'Brace so the back stays neutral'],
  },
  {
    id: 'biceps',
    name: 'Biceps',
    tagline: 'The biceps bends the elbow and turns the palm up. The brachialis under it only bends the elbow.',
    overview:
      'Both biceps heads also cross the shoulder, so the position of the upper arm changes how stretched they are. The brachialis bends the elbow in any grip. One palm-up curl and one neutral-grip hammer curl train both muscles.',
    keys: ['One palm-up curl (Bayesian, incline or preacher)', 'Hammer curls for the brachialis and brachioradialis', 'Elbows still, slow lowering', 'Count rows and pulldowns as half a set'],
  },
  {
    id: 'triceps',
    name: 'Triceps',
    tagline: 'The triceps straightens the elbow and makes up a little over half of the upper arm muscle.',
    overview:
      'The long head also crosses the shoulder and is fully stretched only with the arm overhead, so include an overhead extension. In a 2023 comparison it grew the triceps more than the same exercise with the arm at the side. Pushdowns and presses train the lateral and medial heads.',
    keys: ['Start with an overhead extension', 'Add pushdowns', 'Count presses as half a set', 'Straighten the elbow fully on every rep'],
  },
  {
    id: 'forearms',
    name: 'Forearms',
    tagline: 'The forearm muscles grip the bar and move the wrist. The brachioradialis also bends the elbow.',
    overview:
      'Heavy pulling and holding already give them a lot of work. Hammer curls train the brachioradialis. If your grip or forearm size is behind, add light wrist curls with high reps.',
    keys: ['Hammer curls for the brachioradialis', 'Wrist curls and reverse wrist curls, 15–25 reps', 'Deadlifts without straps while your grip holds'],
  },
  {
    id: 'core',
    name: 'Abs & core',
    tagline: 'The abs bend the spine forward. The obliques turn it and bend it sideways.',
    overview:
      'Train them with added load like any other muscle: cable crunches, leg raises that curl the pelvis up, and woodchops. How visible they are depends mostly on body fat, so on what you eat.',
    keys: ['Loaded crunches on the cable', 'Leg raises that end with the pelvis curled up', 'Woodchops for the obliques', 'Body fat decides how visible the abs are'],
  },
  {
    id: 'legs',
    name: 'Legs & glutes',
    tagline: 'The quads straighten the knee, the glutes and hamstrings straighten the hip, and the calves lift the heel.',
    overview:
      'A squat or hex-bar lift plus an RDL covers most of the legs. In a 10-week study squats did not grow the rectus femoris or the hamstrings, so add leg extensions and seated leg curls.',
    keys: ['Squat or hex bar for the quads, glutes and adductors', 'RDL and seated leg curl for the hamstrings', 'Leg extension for the rectus femoris', 'Calves: pause in the stretch'],
  },
];

export const GROUP_BY_ID = Object.fromEntries(GROUPS.map((g) => [g.id, g])) as Record<GroupId, Group>;

export const musclesInGroup = (id: GroupId): MuscleId[] => MUSCLES.filter((m) => m.group === id).map((m) => m.id);
