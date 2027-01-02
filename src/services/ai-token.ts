import { getAuth, getIdToken } from 'firebase/auth';
import { firebaseApp } from './firebase/firebase-client';
export async function aiToken() {
  const user = getAuth(firebaseApp()).currentUser;
  if (!user?.emailVerified) throw new Error('Sign in and verify your email first.');
  return getIdToken(user);
}
