export function firebaseErrorMessage(error: unknown) {
  const code = String((error as { code?: string })?.code ?? '');
  if (/invalid-credential|wrong-password|user-not-found/.test(code)) return 'Email or password is incorrect.';
  if (code.includes('email-already-in-use')) return 'Could not create this account. Try signing in or resetting your password.';
  if (code.includes('weak-password')) return 'Use a stronger password with at least 8 characters.';
  if (code.includes('invalid-email')) return 'Enter a valid email address.';
  if (/network-request-failed|unavailable|deadline-exceeded/.test(code)) return 'Connection problem. Try again when online.';
  if (/too-many-requests|quota-exceeded|resource-exhausted/.test(code)) return 'Service limit reached. Wait before trying again; local tracking remains available.';
  if (code.includes('requires-recent-login')) return 'Sign in again before deleting your account.';
  if (code.includes('account-exists-with-different-credential')) return 'Sign in with your existing method, then link Google from Profile.';
  if (/popup-closed|cancelled|canceled/.test(code)) return 'Sign-in canceled.';
  if (code.includes('permission-denied')) return 'Cloud access could not be verified. Confirm your email and try again.';
  if (code.includes('operation-not-allowed')) return 'This sign-in method is still being configured. Try the local demo or contact support.';
  return 'Account action could not be completed. Try again or contact support.';
}
