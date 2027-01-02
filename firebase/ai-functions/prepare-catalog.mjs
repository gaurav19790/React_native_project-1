// Build asset; no credentials or customer data are copied.
import { copyFileSync } from 'node:fs';
copyFileSync(new URL('../../src/data/exercises.json', import.meta.url), new URL('./exercises.json', import.meta.url));
