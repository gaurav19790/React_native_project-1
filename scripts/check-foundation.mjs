import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const plan = read('firebase/foundation.json');
const aliases = read('.firebaserc').projects;
assert.equal(plan.billingPlan, 'SPARK', 'A paid plan needs an explicit revised owner decision.');
assert.equal(plan.monthlyPaidBudgetINR, 0);
for (const capability of ['cloudFunctionsEnabled', 'cloudStorageEnabled', 'paidAiEnabled', 'phoneOtpEnabled', 'customerMigrationEnabled'])
  assert.equal(plan[capability], false, `${capability} is outside the free foundation.`);
assert.notEqual(aliases.staging, aliases.production);
const testSdk = read('firebase/config/foundation.google-services.json');
assert.equal(testSdk.project_info.project_id, plan.environments.staging.projectId);
assert.ok(testSdk.client.some((client) =>
  client.client_info.mobilesdk_app_id === plan.testAndroidAppId &&
  client.client_info.android_client_info.package_name === plan.testAndroidPackage));
for (const environment of ['staging', 'production']) {
  const expected = plan.environments[environment];
  assert.equal(aliases[environment], expected.projectId);
  const sdk = read(`firebase/config/${environment}.google-services.json`);
  assert.equal(sdk.project_info.project_id, expected.projectId);
  assert.ok(sdk.client.some((client) =>
    client.client_info.mobilesdk_app_id === expected.androidAppId &&
    client.client_info.android_client_info.package_name === plan.androidPackage));
}
const production = read('firebase.json');
assert.equal(production.firestore.location, plan.databaseRegion);
assert.equal(production.auth.providers.anonymous, false);
assert.equal(production.auth.providers.emailPassword, true);
for (const path of ['firebase.json', 'firebase.staging.json']) {
  const config = read(path);
  assert.equal(config.auth.providers.anonymous, false, 'Temporary guest sign-in must be disabled after foundation checks.');
  assert.equal(config.functions, undefined, 'No paid Cloud Functions deploy target allowed.');
  assert.equal(config.storage, undefined, 'No Cloud Storage provisioning on Spark.');
  for (const service of ['auth', 'firestore']) assert.equal(config.emulators[service].host, '127.0.0.1');
}
const require = createRequire(import.meta.url);
const configure = require('../app.config.js');
const baseApp = require('../app.json').expo;
const envKeys = ['GYMCOACH_FIREBASE_ENV', 'GYMCOACH_STAGING_APP', 'GYMCOACH_FOUNDATION_CHECK', 'GYMCOACH_SANDBOX_UI', 'EXPO_PUBLIC_STAGING_TEST_CONTROLS'];
const previous = Object.fromEntries(envKeys.map(key => [key, process.env[key]]));
try {
  for (const key of envKeys) delete process.env[key];
  process.env.GYMCOACH_FIREBASE_ENV = 'production';
  process.env.EXPO_PUBLIC_STAGING_TEST_CONTROLS = 'true';
  assert.throws(() => configure({ config: baseApp }), /isolated staging customer app/);
  process.env.GYMCOACH_FIREBASE_ENV = 'staging';
  process.env.GYMCOACH_STAGING_APP = '1';
  const fixture = configure({ config: baseApp });
  assert.equal(fixture.android.package, plan.testAndroidPackage);
  assert.deepEqual(fixture.plugins.find(plugin => Array.isArray(plugin) && plugin[0] === 'expo-build-properties')[1].android.buildArchs, ['arm64-v8a']);
  delete process.env.GYMCOACH_STAGING_APP;
  process.env.GYMCOACH_FIREBASE_ENV = 'production';
  process.env.EXPO_PUBLIC_STAGING_TEST_CONTROLS = 'false';
  const release = configure({ config: baseApp });
  assert.equal(release.android.package, plan.androidPackage);
  assert.equal(release.plugins.find(plugin => Array.isArray(plugin) && plugin[0] === 'expo-build-properties')[1].android.buildArchs, undefined);
} finally {
  for (const key of envKeys) {
    if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
  }
}
console.log('Free-tier foundation checks passed: separate projects, matching packages, paid services off, production rejects test controls.');

const releaseBuilds = read('eas.json').build;
const playInternal = releaseBuilds['firebase-play-internal'];
assert.equal(playInternal.extends, 'release-candidate');
assert.equal(playInternal.android.buildType, 'app-bundle');
assert.equal(playInternal.env.GYMCOACH_FIREBASE_ENV, 'production');
assert.equal(playInternal.env.EXPO_PUBLIC_ACCOUNT_BACKEND, 'firebase');
for (const flag of ['GYMCOACH_STAGING_APP', 'GYMCOACH_FOUNDATION_CHECK', 'GYMCOACH_SANDBOX_UI'])
  assert.equal(playInternal.env[flag], '0');
for (const flag of ['EXPO_PUBLIC_LOCAL_PREVIEW', 'EXPO_PUBLIC_STAGING_TEST_CONTROLS', 'EXPO_PUBLIC_AI_ENABLED', 'EXPO_PUBLIC_REVENUECAT_USE_TEST_STORE'])
  assert.equal(playInternal.env[flag], 'false');
assert.equal(releaseBuilds.production.env.EXPO_PUBLIC_RELEASE_MODE, 'core', 'Production starts with core features until release gates pass.');
assert.equal(releaseBuilds['firebase-customer-preview'].env.EXPO_PUBLIC_RELEASE_MODE, 'full', 'Staging retains full feature verification.');

assert.equal(releaseBuilds['firebase-core-preview'].extends, 'firebase-foundation');
assert.equal(releaseBuilds['firebase-core-preview'].env.GYMCOACH_STAGING_APP, '1');
assert.equal(releaseBuilds['firebase-core-preview'].env.EXPO_PUBLIC_RELEASE_MODE, 'core');

// EAS permits at most five profiles in an inheritance chain.
for (const profileName of Object.keys(releaseBuilds)) {
  const seen = new Set();
  let name = profileName;
  while (name) {
    assert.ok(!seen.has(name), `EAS profile inheritance cycle: ${profileName}`);
    seen.add(name);
    assert.ok(releaseBuilds[name], `Unknown EAS parent profile: ${name}`);
    assert.ok(seen.size <= 5, `EAS inheritance exceeds five profiles: ${profileName}`);
    name = releaseBuilds[name].extends;
  }
}
