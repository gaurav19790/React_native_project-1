import { getAuth, getIdTokenResult } from '@react-native-firebase/auth';
import { firebaseApp } from '../../services/firebase/firebase-client.native';
import { testerRoleActive } from './tester-policy';

export async function readTesterAccess(uid: string, forceRefresh = false) {
  const user = getAuth(firebaseApp()).currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) return false;
  const token = await getIdTokenResult(user, forceRefresh).catch(() => getIdTokenResult(user, false));
  const expires = Date.parse(token.expirationTime);
  if (getAuth(firebaseApp()).currentUser?.uid !== uid || token.claims.email_verified !== true || !Number.isFinite(expires) || expires <= Date.now()) return false;
  return testerRoleActive(token.claims);
}
