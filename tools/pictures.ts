// npx tsx tools/pictures.ts > jobs.json   Lists every picture tools/pictures.py has to draw.
import { VIEW } from '../src/body3d/anatomy.ts';
import { EXERCISES } from '../src/data/exercises.ts';
import { GROUPS, musclesInGroup } from '../src/data/groups.ts';
import type { MuscleId } from '../src/data/types.ts';

const rad = Math.PI / 180;
function view(ids: MuscleId[]) {
  const x = ids.reduce((n, id) => n + Math.cos(VIEW[id][0] * rad), 0), y = ids.reduce((n, id) => n + Math.sin(VIEW[id][0] * rad), 0);
  return [Math.hypot(x, y) > .35 * ids.length ? Math.atan2(y, x) / rad : VIEW[ids[0]][0], ids.reduce((n, id) => n + VIEW[id][1], 0) / ids.length];
}
console.log(JSON.stringify([
  ...EXERCISES.map((e) => ({ file: `exercises/${e.id}`, size: [880, 660], primary: e.primary, secondary: e.secondary, view: view(e.primary) })),
  ...GROUPS.map((g) => ({ file: `groups/${g.id}`, size: [560, 560], primary: musclesInGroup(g.id), secondary: [], view: view(musclesInGroup(g.id)) })),
]));
