import { readFile, writeFile } from 'node:fs/promises';

const source = JSON.parse(await readFile(new URL('../src/data/exercises.json', import.meta.url), 'utf8'));
const quote = value => "'" + value.replaceAll("'", "''") + "'";
const records = source.filter(e => e.images.length >= 2 && e.instructions.length > 0);
const sql = '-- Generated from the pinned source in src/data/exercise-source.json. Do not edit by hand.\n' +
  'insert into public.exercise_catalog(id, record) values\n' +
  records.map(e => `(${quote(e.id)}, ${quote(JSON.stringify(e))}::jsonb)`).join(',\n') +
  '\non conflict (id) do update set record = excluded.record;\n';
await writeFile(new URL('../supabase/migrations/202611190003_exercise_seed.sql', import.meta.url), sql);
console.log(`Generated ${records.length} exercise records with two or more reference photos each.`);
