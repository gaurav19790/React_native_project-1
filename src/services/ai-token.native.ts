import { getAuth, getIdToken } from '@react-native-firebase/auth';
import { firebaseApp } from './firebase/firebase-client.native';
export async function aiToken() {
  const user = getAuth(firebaseApp()).currentUser;
  if (!user?.emailVerified) throw new Error('Sign in and verify your email first.');
  return getIdToken(user);
}
