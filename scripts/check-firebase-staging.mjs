// Explicit live staging smoke test. Uses disposable identities; sends no emails.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const plan = JSON.parse(readFileSync('firebase/foundation.json', 'utf8'));
const sdk = JSON.parse(readFileSync('firebase/config/staging.google-services.json', 'utf8'));
const project = plan.environments.staging.projectId;
assert.equal(project, 'gymcoach-19790-staging');
assert.equal(sdk.project_info.project_id, project);
const key = sdk.client[0].api_key[0].current_key;
const identity = `https://identitytoolkit.googleapis.com/v1/accounts:`;
const base = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
const accounts = [];
let own;
const report = { checkedAt: new Date().toISOString(), project, passed: false };
async function request(url, options = {}) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(30000) });
}
async function account() {
  const response = await request(`${identity}signUp?key=${key}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }),
  });
  if (!response.ok) throw new Error(`Staging test login failed (${response.status}).`);
  const value = await response.json();
  accounts.push(value);
  return value;
}
try {
  const owner = await account();
  const other = await account();
  own = `${base}/foundationChecks/${owner.localId}`;
  const fields = { ownerUid: { stringValue: owner.localId }, status: { stringValue: 'ok' } };
  const created = await request(`${base}:commit`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner.idToken}` },
    body: JSON.stringify({ writes: [{
      update: { name: own.slice('https://firestore.googleapis.com/v1/'.length), fields },
      updateTransforms: [{ fieldPath: 'checkedAt', setToServerValue: 'REQUEST_TIME' }],
    }] }),
  });
  assert.equal(created.status, 200, 'Private staging probe write must succeed.');
  const saved = await request(own, { headers: { Authorization: `Bearer ${owner.idToken}` } });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).fields.status.stringValue, 'ok');
  const foreign = await request(own, { headers: { Authorization: `Bearer ${other.idToken}` } });
  assert.equal(foreign.status, 403, 'Another account must not read the probe.');
  const guest = await request(own);
  assert.equal(guest.status, 403, 'Unauthenticated callers must not read the probe.');
  const privilege = await request(`${base}/entitlements/${owner.localId}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner.idToken}` },
    body: JSON.stringify({ fields: { active: { booleanValue: true } } }),
  });
  assert.equal(privilege.status, 403, 'Clients must not grant themselves subscriptions.');
  report.passed = true;
  report.checks = ['temporary auth', 'private write/read', 'cross-user denial', 'anonymous denial', 'entitlement-write denial'];
} catch (error) {
  report.error = error.message;
  process.exitCode = 1;
} finally {
  const cleanup = [];
  if (own && accounts[0]) cleanup.push((await request(own, { method: 'DELETE', headers: { Authorization: `Bearer ${accounts[0].idToken}` } })).ok);
  for (const user of accounts) cleanup.push((await request(`${identity}delete?key=${key}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: user.idToken }),
  })).ok);
  report.cleanupPassed = cleanup.every(Boolean);
  if (!report.cleanupPassed) process.exitCode = 1;
  mkdirSync('artifacts', { recursive: true });
  writeFileSync('artifacts/firebase-staging-smoke.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
}
