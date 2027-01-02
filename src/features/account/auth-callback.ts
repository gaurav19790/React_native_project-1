export const nativeAuthRedirect = 'fitform://auth/callback';

export function authRedirect(platform: string, webOrigin?: string): string {
  if (platform !== 'web') return nativeAuthRedirect;
  const url = new URL(webOrigin ?? '');
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
    throw new Error('Sign-in requires HTTPS or the local development server.');
  return `${url.origin}/?auth_callback=1`;
}

export type AuthCallback = { code: string } | { error: string };
export function readAuthCallback(raw: string, expected: string): AuthCallback | null {
  let url: URL, target: URL;
  try { url = new URL(raw); target = new URL(expected); } catch { return null; }
  if (url.username || url.password || url.protocol !== target.protocol) return null;
  if (target.protocol === 'fitform:') {
    const path = `${url.hostname}${url.pathname}`.replace(/^\/+|\/+$/g, '');
    if (url.port || path !== 'auth/callback') return null;
  } else if (url.origin !== target.origin || url.pathname !== '/' || url.searchParams.get('auth_callback') !== '1') return null;
  const fragment = new URLSearchParams(url.hash.slice(1));
  if (url.searchParams.has('error') || fragment.has('error')) {
    const message = url.searchParams.get('error_description') ?? fragment.get('error_description') ?? 'Sign-in was canceled or could not be completed.';
    return { error: message.replace(/[\u0000-\u001f]/g, ' ').slice(0, 400) };
  }
  // PKCE only. Do not accept a session supplied in an arbitrary deep link.
  if (fragment.has('access_token') || fragment.has('refresh_token'))
    return { error: 'Your email may be confirmed. Return to sign in with your password, or request a new confirmation code.' };
  const codes = url.searchParams.getAll('code');
  if (codes.length !== 1 || !codes[0] || codes[0].length > 4096) return null;
  return { code: codes[0] };
}
