export async function validRevenueCatAuthorization(provided: string | null, secret: string) {
  if (!secret) return false;
  const digest = async (s: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([digest(`Bearer ${secret}`), digest(provided ?? '')]);
  return a.reduce((diff, byte, i) => diff | (byte ^ b[i]), 0) === 0;
}
