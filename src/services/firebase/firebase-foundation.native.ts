import { getApp } from '@react-native-firebase/app';
import { deleteUser, getAuth, signInAnonymously } from '@react-native-firebase/auth';
import { deleteDoc, doc, getDocFromServer, getFirestore, serverTimestamp, setDoc } from '@react-native-firebase/firestore';

// Only the staging internal build calls this. It never changes Supabase identity.
export async function runFirebaseFoundationProbe(expectedProject: string) {
  const app = getApp();
  if (expectedProject !== 'gymcoach-19790-staging' || app.options.projectId !== expectedProject)
    throw new Error('Foundation probe rejected a non-staging Firebase project.');
  const auth = getAuth(app);
  if (auth.currentUser) throw new Error('Foundation probe requires a fresh test installation.');
  const { user } = await signInAnonymously(auth);
  const db = getFirestore(app);
  const own = doc(db, 'foundationChecks', user.uid);
  try {
    await setDoc(own, { ownerUid: user.uid, status: 'ok', checkedAt: serverTimestamp() });
    const saved = await getDocFromServer(own);
    if (saved.data()?.status !== 'ok') throw new Error('Firebase staging write/read did not reconcile.');
    try {
      await getDocFromServer(doc(db, 'foundationChecks', 'another-user'));
      throw new Error('Cross-user read unexpectedly succeeded.');
    } catch (error) {
      if (!String((error as { code?: string }).code).includes('permission-denied')) throw error;
    }
    try {
      await setDoc(doc(db, 'entitlements', user.uid), { active: true });
      throw new Error('Client entitlement write unexpectedly succeeded.');
    } catch (error) {
      if (!String((error as { code?: string }).code).includes('permission-denied')) throw error;
    }
  } finally {
    // Delete the probe before its identity. Surface cleanup failures for review.
    await deleteDoc(own);
    await deleteUser(user);
  }
  return { project: expectedProject, auth: 'passed', privateData: 'passed', crossUser: 'denied', entitlementWrite: 'denied', cleanup: 'passed' };
}
