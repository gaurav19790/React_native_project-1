import assert from 'node:assert/strict';
import test from 'node:test';
import { createTimedFetch } from '../../src/services/network';

const stalledFetch: typeof fetch = (_input, init) => new Promise((_resolve, reject) => {
  if (init?.signal?.aborted) reject(new Error('aborted'));
  else init?.signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
});
test('stalled account requests abort instead of leaving the app loading forever', async () => {
  await assert.rejects(createTimedFetch(stalledFetch, 10)('https://example.invalid/auth'), /aborted/);
});
test('SDK cancellation remains effective and successful requests preserve their response', async () => {
  const controller = new AbortController();
  const pending = createTimedFetch(stalledFetch)('https://example.invalid/ai', { signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, /aborted/);
  const response = new Response('ok', { status: 201 });
  const request = createTimedFetch(async () => response, 10);
  assert.equal(await request('https://example.invalid'), response);
});
