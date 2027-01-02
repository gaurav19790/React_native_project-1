import test from 'node:test';
import assert from 'node:assert/strict';
import { accountIsDeleting, markAccountDeleting, removeAccountFitness } from '../../src/features/account/account-deletion';

test('a failed removal frees only the affected pending write lock', async () => {
  await assert.rejects(removeAccountFitness('first', async () => {
    assert.equal(accountIsDeleting('first'), true);
    assert.equal(accountIsDeleting('other'), false);
    await assert.rejects(removeAccountFitness('first', async () => {}), /DELETION_PENDING/);
    throw new Error('offline');
  }), /offline/);
  assert.equal(accountIsDeleting('first'), false);
  await removeAccountFitness('first', async () => {});
  assert.equal(accountIsDeleting('first'), true);
});

test('an existing deletion marker survives failed retries', async () => {
  markAccountDeleting('pending');
  await assert.rejects(removeAccountFitness('pending', async () => { throw new Error('offline'); }));
  assert.equal(accountIsDeleting('pending'), true);
});
