import assert from 'node:assert/strict';
import test from 'node:test';
import { encryptedStorage } from '../../src/services/storage/encrypted-storage';

test('storage migrates legacy sessions only after ciphertext commits and serializes removal', async () => {
  const entries = new Map([['session', 'legacy session 🔐']]);
  let failWrite = true;
  const storage = {
    getItem: async (key: string) => entries.get(key) ?? null,
    setItem: async (key: string, value: string) => { if (failWrite) throw new Error('disk full'); entries.set(key, value); },
    removeItem: async (key: string) => { entries.delete(key); },
  };
  const adapter = encryptedStorage(storage, async (v) => `sealed:${v}`, async (v) => {
    if (!v.startsWith('sealed:')) throw new Error('invalid ciphertext');
    return v.slice(7);
  });
  await assert.rejects(adapter.getItem('session'), /disk full/);
  assert.equal(entries.get('session'), 'legacy session 🔐');
  failWrite = false;
  assert.equal(await adapter.getItem('session'), 'legacy session 🔐');
  assert.equal(entries.has('session'), false);
  await Promise.all([adapter.setItem('session', 'new'), adapter.removeItem('session')]);
  assert.equal(await adapter.getItem('session'), null);
  entries.set('gymcoach:encrypted:v1:session', 'corrupt');
  entries.set('session', 'stale plaintext');
  await assert.rejects(adapter.getItem('session'), /invalid ciphertext/);
});
