import { readFileSync } from 'node:fs';
import { before, after, beforeEach, test } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
let env;
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-gymcoach-customers',
  firestore: { host: '127.0.0.1', port: 8085, rules: readFileSync('firebase/firestore.customer.rules', 'utf8') } }); });
after(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });
const client = (uid, verified = true) => env.authenticatedContext(uid, { email_verified: verified }).firestore();
const account = (uid) => ({ ownerUid: uid, status: 'active', createdAt: serverTimestamp() });
const fitness = (uid, revision = 1) => ({ ownerUid: uid, schemaVersion: 1, revision, updatedAt: serverTimestamp(), payload: '{}' });

test('private customer data rejects guests, unverified accounts, cross-user access and public queries', async () => {
  const a = client('a'); const b = client('b'); const guest = env.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(doc(a, 'accounts/a'), account('a')));
  await assertSucceeds(setDoc(doc(a, 'accounts/a/fitness/current'), fitness('a')));
  await assertSucceeds(getDoc(doc(a, 'accounts/a/fitness/current')));
  for (const db of [b, guest, client('a', false)]) {
    await assertFails(getDoc(doc(db, 'accounts/a')));
    await assertFails(getDoc(doc(db, 'accounts/a/fitness/current')));
    await assertFails(setDoc(doc(db, 'accounts/a/fitness/current'), fitness('a', 2)));
    await assertFails(deleteDoc(doc(db, 'accounts/a/fitness/current')));
  }
  await assertFails(getDocs(collection(guest, 'accounts')));
  await assertFails(getDocs(collection(b, 'accounts')));
  await assertFails(setDoc(doc(client('new', false), 'accounts/new'), account('new')));
  await assertFails(setDoc(doc(a, 'entitlements/a'), { active: true }));
});

test('validators reject hijacking, schema pollution, omitted fields, oversized payloads and revision replay', async () => {
  const a = client('a');
  await assertFails(setDoc(doc(a, 'accounts/a'), { ...account('a'), role: 'admin' }));
  await assertFails(setDoc(doc(a, 'accounts/a'), account('b')));
  await assertFails(setDoc(doc(a, 'accounts/a/fitness/current'), fitness('a')));
  await assertSucceeds(setDoc(doc(a, 'accounts/a'), account('a')));
  const target = doc(a, 'accounts/a/fitness/current');
  for (const bad of [{ ...fitness('a'), ownerUid: 'b' }, { ...fitness('a'), revision: 2 },
    { ...fitness('a'), payload: '{' + 'a'.repeat(200001) + '}' },
    { ...fitness('a'), payload: 5 }, { ...fitness('a'), paid: true }])
    await assertFails(setDoc(target, bad));
  await assertSucceeds(setDoc(target, fitness('a')));
  for (const bad of [{ ...fitness('a', 2), ownerUid: 'b' }, { ...fitness('a', 2), schemaVersion: 9 },
    { ...fitness('a', 2), payload: '{}' + 'x'.repeat(200001) }, { ...fitness('a', 2), role: 'admin' },
    { ownerUid: 'a', revision: 2, payload: '{}' }, fitness('a', 1)])
    await assertFails(setDoc(target, bad));
  await assertSucceeds(setDoc(target, fitness('a', 2)));
  await assertFails(updateDoc(doc(a, 'accounts/a'), { ownerUid: 'b' }));
  await assertFails(updateDoc(doc(a, 'accounts/a'), { createdAt: serverTimestamp() }));
});

test('deletion is one-way and blocks token replay, undelete and writes in the deletion batch', async () => {
  const a = client('a'); const parent = doc(a, 'accounts/a'); const target = doc(a, 'accounts/a/fitness/current');
  await setDoc(parent, account('a')); await setDoc(target, fitness('a'));
  const invalidBatch = writeBatch(a);
  invalidBatch.update(parent, { status: 'deleting', deletionAt: serverTimestamp() });
  invalidBatch.set(target, fitness('a', 2));
  await assertFails(invalidBatch.commit());
  const deletion = writeBatch(a);
  deletion.update(parent, { status: 'deleting', deletionAt: serverTimestamp() }); deletion.delete(target);
  await assertSucceeds(deletion.commit());
  await assertFails(getDoc(target));
  await assertFails(setDoc(target, fitness('a')));
  await assertFails(setDoc(parent, account('a')));
  await assertFails(deleteDoc(parent));
});

test('new authenticated device replaces old tokens without allowing replay, forgery or cross-user access', async () => {
  const login = (uid, authTime) => env.authenticatedContext(uid, { email_verified: true, auth_time: authTime }).firestore();
  const first = login('device-user', 100);
  const second = login('device-user', 101);
  const path = 'deviceSessions/device-user';
  const session = (authTime, installationId) => ({ authTime, installationId, updatedAt: serverTimestamp() });
  await setDoc(doc(first, 'accounts/device-user'), account('device-user'));
  await setDoc(doc(first, 'accounts/device-user/fitness/current'), fitness('device-user'));
  await assertSucceeds(setDoc(doc(first, path), session(100, 'first-installation')));
  await assertFails(setDoc(doc(first, path), session(999, 'forged-installation')));
  await assertFails(setDoc(doc(first, path), session(100, 'other-installation')));
  await assertFails(deleteDoc(doc(first, path)));
  await assertFails(getDoc(doc(login('other', 102), path)));
  await assertFails(getDocs(collection(first, 'deviceSessions')));
  await assertSucceeds(setDoc(doc(second, path), session(101, 'second-installation')));
  await assertFails(getDoc(doc(first, 'accounts/device-user')));
  await assertFails(getDoc(doc(first, 'accounts/device-user/fitness/current')));
  await assertFails(setDoc(doc(first, 'accounts/device-user/fitness/current'), fitness('device-user', 2)));
  await assertFails(deleteDoc(doc(first, 'accounts/device-user/fitness/current')));
  await assertFails(setDoc(doc(first, path), session(100, 'first-installation')));
  await assertSucceeds(getDoc(doc(first, path))); // previous app can observe replacement and sign out
  await assertSucceeds(getDoc(doc(second, 'accounts/device-user/fitness/current')));
  await assertSucceeds(setDoc(doc(second, 'accounts/device-user/fitness/current'), fitness('device-user', 2)));
  const back = login('device-user', 102);
  await assertSucceeds(setDoc(doc(back, path), session(102, 'first-installation')));
  await assertFails(getDoc(doc(second, 'accounts/device-user/fitness/current')));
});
