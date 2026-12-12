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
