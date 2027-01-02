// Keep local Android development on the test application and Firebase project.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const local = existsSync('.android-local.json') ? json('.android-local.json') : {};
const env = { ...process.env };
for (const [key, value] of Object.entries({
  ANDROID_HOME: local.sdk, ANDROID_SDK_ROOT: local.sdk, JAVA_HOME: local.jdk,
  GRADLE_USER_HOME: local.gradle, TEMP: local.temp, TMP: local.temp,
})) {
  if (!value) continue;
  if (!existsSync(value)) throw Error('Check ' + key + ' in .android-local.json. Folder missing: ' + value);
  env[key] = value;
}
if (local.gradle) {
  env.GRADLE_OPTS = [env.GRADLE_OPTS, '-Dorg.gradle.workers.max=2',
    '-Dorg.gradle.project.kotlin.compiler.execution.strategy=in-process',
    '-Dorg.gradle.daemon.idletimeout=120000'].filter(Boolean).join(' ');
}
Object.assign(env, {
  GYMCOACH_FIREBASE_ENV: 'staging', GYMCOACH_STAGING_APP: '1',
  GYMCOACH_FOUNDATION_CHECK: '0', GYMCOACH_SANDBOX_UI: '0',
  EXPO_PUBLIC_ACCOUNT_BACKEND: 'firebase', EXPO_PUBLIC_LOCAL_PREVIEW: 'false',
  EXPO_PUBLIC_STAGING_TEST_CONTROLS: 'false', EXPO_PUBLIC_RELEASE_MODE: 'full',
  EXPO_PUBLIC_ADMOB_USE_TEST_ADS: 'true', EXPO_PUBLIC_REVENUECAT_USE_TEST_STORE: 'true',
  EXPO_PUBLIC_AI_ENABLED: 'false',
});
const args = process.argv.slice(2);
if (args.some(arg => /^--(binary|variant|app-id)(=|$)/.test(arg))) {
  throw Error('npm run android is for the staging debug build only.');
}
const foundation = json('firebase/foundation.json');
const baseId = foundation.androidPackage;
const testId = baseId + '.foundation';
const googleFile = 'firebase/config/foundation.google-services.json';
const verifyFirebase = file => {
  const sdk = json(file);
  if (sdk.project_info.project_id !== foundation.environments.staging.projectId ||
      !sdk.client.some(c => c.client_info.android_client_info.package_name === testId)) {
    throw Error('Expected GymCoach Test staging Firebase registration in ' + file);
  }
};
verifyFirebase(googleFile);
const gradle = 'android/app/build.gradle';
if (existsSync(gradle)) {
  // Expo skips prebuild when android/ exists. A previous release build may have generated
  // a production project. Only overlay its debug variant, leaving release inputs intact.
  const source = readFileSync(gradle, 'utf8');
  const id = source.match(/^\s*applicationId\s+['"]([^'"]+)['"]/m)?.[1];
  if (id === baseId) {
    const debug = 'android/app/src/debug';
    const services = debug + '/google-services.json';
    const strings = debug + '/res/values/strings.xml';
    const block = /(buildTypes\s*\{\s*debug\s*\{)/;
    const suffix = 'applicationIdSuffix ".foundation"';
    if (!block.test(source) || (source.includes('applicationIdSuffix') &&
        !/buildTypes\s*\{\s*debug\s*\{\s*applicationIdSuffix "\.foundation"/.test(source))) {
      throw Error('Unexpected Android variants. Confirm the debug application ID before installing.');
    }
    if (existsSync(services)) verifyFirebase(services);
    mkdirSync(debug + '/res/values', { recursive: true });
    if (!existsSync(services)) writeFileSync(services, readFileSync(googleFile), { flag: 'wx' });
    if (!existsSync(strings)) writeFileSync(strings,
      '<resources><string name="app_name">GymCoach Test</string></resources>\n', { flag: 'wx' });
    if (!source.includes(suffix)) writeFileSync(gradle, source.replace(block, '$1\n            ' + suffix));
  } else if (id === testId && !source.includes('applicationIdSuffix')) {
    verifyFirebase('android/app/google-services.json');
  } else {
    throw Error('Unknown Android app ID. Stopped before installing.');
  }
}
console.log('GymCoach Test | Firebase staging | ' + testId + ' | SDK ' + (env.ANDROID_HOME || 'default'));
const run = spawnSync(process.execPath, [resolve('node_modules/expo/bin/cli'), 'run:android',
  '--app-id', testId, ...args], { stdio: 'inherit', env });
if (run.error) throw run.error;
process.exitCode = run.status ?? 1;
