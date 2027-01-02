// Back up hand-adjusted native build source without signing files or generated outputs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { credentialFindings } from './security-policy.mjs';

const files = [
  'build.gradle', 'settings.gradle', 'gradle.properties', 'gradle/wrapper/gradle-wrapper.properties',
  'app/build.gradle', 'app/proguard-rules.pro', 'app/src/main/AndroidManifest.xml',
  'app/src/main/java/com/gaurav19790/gymcoach/MainActivity.kt',
  'app/src/main/java/com/gaurav19790/gymcoach/MainApplication.kt',
  'app/src/main/res/xml/gymcoach_data_extraction_rules.xml',
];
for (const relative of files) {
  const content = readFileSync(resolve('android', relative), 'utf8');
  if (credentialFindings(content).length) throw new Error(`Private credential detected in native source: ${relative}`);
  const target = resolve('native-config/android', relative);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content.split(/\r?\n/).map(line=>line.trimEnd()).join('\n').trimEnd()+'\n');
}
console.log(`Saved ${files.length} native configuration/source files; no signing credentials included.`);
