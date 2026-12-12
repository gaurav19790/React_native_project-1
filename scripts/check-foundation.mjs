import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
console.log('Free-tier foundation checks passed: separate projects, package/config match, paid services disabled.');
