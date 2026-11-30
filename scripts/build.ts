import { build } from 'esbuild';
import { clean, esbuildOptions, writeShell } from './shared.ts';
import { EXERCISES } from '../src/data/exercises.ts';
import { MUSCLES } from '../src/data/muscles.ts';
import { GROUPS } from '../src/data/groups.ts';
import { EXERCISE_IDS, GROUP_IDS, MUSCLE_IDS } from '../server/ids.ts';

const check = (name: string, content: string[], server: readonly string[]) => {
  const missing = content.filter((id) => !server.includes(id));
  if (missing.length) throw new Error(`server/ids.ts is missing ${name}: ${missing.join(', ')}`);
};
check('exercises', EXERCISES.map((e) => e.id), EXERCISE_IDS);
check('muscles', MUSCLES.map((m) => m.id), MUSCLE_IDS);
check('groups', GROUPS.map((g) => g.id), GROUP_IDS);

for (const m of MUSCLES) for (const e of m.exercises) if (!EXERCISES.find((x) => x.id === e)) throw new Error(`${m.id} references unknown exercise ${e}`);

await clean();
const result = await build(esbuildOptions(false));
await writeShell(result.metafile!, { dev: false });
console.log('\n✓ Built to dist/');
