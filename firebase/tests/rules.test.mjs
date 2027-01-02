import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';

const projectId = 'demo-gymcoach-foundation';
const options = (rules) => ({ projectId, firestore: { host: '127.0.0.1', port: 8085, rules } });
test('staging foundation allows only valid private probes and rejects privilege escalation', async () => {
  const env = await initializeTestEnvironment(options(readFileSync('firebase/firestore.staging.rules', 'utf8')));
  try {
    await env.clearFirestore();
    const owner = env.authenticatedContext('owner').firestore();
    const other = env.authenticatedContext('other').firestore();
    const guest = env.unauthenticatedContext().firestore();
    const own = doc(owner, 'foundationChecks', 'owner');
    await assertSucceeds(setDoc(own, { ownerUid: 'owner', status: 'ok', checkedAt: serverTimestamp() }));
    assert.equal((await assertSucceeds(getDoc(own))).data().status, 'ok');
    await assertSucceeds(updateDoc(own, { checkedAt: serverTimestamp() }));
    await assertFails(getDoc(doc(other, 'foundationChecks', 'owner')));
    await assertFails(getDoc(doc(guest, 'foundationChecks', 'owner')));
    await assertFails(setDoc(doc(other, 'foundationChecks', 'owner'), { ownerUid: 'other', status: 'ok', checkedAt: serverTimestamp() }));
    await assertFails(updateDoc(own, { ownerUid: 'other', checkedAt: serverTimestamp() }));
    await assertFails(updateDoc(own, { admin: true, checkedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(owner, 'foundationChecks', 'owner'), { ownerUid: 'owner' }));
    await assertFails(setDoc(doc(owner, 'entitlements', 'owner'), { active: true }));
    await assertFails(getDoc(doc(owner, 'users', 'owner')));
  } finally { await env.cleanup(); }
});

test('production foundation denies all client data access even to authenticated callers', async () => {
  const env = await initializeTestEnvironment(options(readFileSync('firebase/firestore.production.rules', 'utf8')));
  try {
    for (const context of [env.unauthenticatedContext(), env.authenticatedContext('owner'), env.authenticatedContext('owner', { admin: true })]) {
      const db = context.firestore();
      for (const collection of ['users', 'foundationChecks', 'entitlements']) {
        await assertFails(getDoc(doc(db, collection, 'owner')));
        await assertFails(setDoc(doc(db, collection, 'owner'), { active: true }));
      }
    }
  } finally { await env.cleanup(); }
});
