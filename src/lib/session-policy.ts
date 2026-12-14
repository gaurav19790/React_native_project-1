export function invalidAccountSession(error: unknown): boolean {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  return ['auth/user-disabled', 'auth/user-not-found', 'auth/user-token-expired',
    'auth/invalid-user-token', 'auth/id-token-revoked', 'auth/id-token-expired'].includes(code);
}
