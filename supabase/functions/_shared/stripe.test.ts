import { verifyStripeSignature } from './stripe.ts';

async function sign(raw: string, timestamp: number, secret = 'whsec_test') {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${timestamp}.${raw}`),
  );
  return `t=${timestamp},v1=${[...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}
Deno.test(
  'webhook verifies exact raw body and rejects forged, altered and stale deliveries',
  async () => {
    const timestamp = 1800000000;
    const raw = '{"id":"evt_1"}';
    const header = await sign(raw, timestamp);
    if (!(await verifyStripeSignature(raw, header, 'whsec_test', timestamp * 1000)))
      throw new Error('Valid signature rejected');
    if (await verifyStripeSignature(raw + ' ', header, 'whsec_test', timestamp * 1000))
      throw new Error('Changed body accepted');
    if (await verifyStripeSignature(raw, header, 'wrong_secret', timestamp * 1000))
      throw new Error('Wrong secret accepted');
    if (await verifyStripeSignature(raw, header, 'whsec_test', (timestamp + 301) * 1000))
      throw new Error('Stale event accepted');
    if (await verifyStripeSignature(raw, 't=nope,v1=forged', 'whsec_test', timestamp * 1000))
      throw new Error('Forged header accepted');
    if (
      !(await verifyStripeSignature(
        raw,
        `${header},payload=ignored,v1=bad`,
        'whsec_test',
        timestamp * 1000,
      ))
    )
      throw new Error('Rotation/extra signature fields rejected');
  },
);
