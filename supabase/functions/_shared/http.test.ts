import { body, HttpError } from './http.ts';
Deno.test('bounded JSON reading rejects oversized streams and invalid JSON', async () => {
  const parsed = await body(
    new Request('http://localhost', { method: 'POST', body: '{"ok":true}' }),
  );
  if (!parsed.ok) throw new Error('Valid body rejected');
  for (const [raw, limit, code] of [
    ['{"large":"payload"}', 5, 413],
    ['broken', 100, 400],
  ] as const) {
    let error: unknown;
    try {
      await body(new Request('http://localhost', { method: 'POST', body: raw }), limit);
    } catch (e) {
      error = e;
    }
    if (!(error instanceof HttpError) || error.status !== code)
      throw new Error('Invalid payload accepted');
  }
});
