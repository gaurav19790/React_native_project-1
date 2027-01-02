import { getAuth, getIdTokenResult } from 'firebase/auth';
import { doc, getFirestore, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { firebaseApp } from '../../services/firebase/firebase-client';
import { deviceInstallationId } from './device-installation';
import { deviceSessionDecision, DEVICE_SESSION_ENDED, type DeviceSession } from './device-session-policy';

export async function watchDeviceSession(uid: string, onEnded: () => void, onError: (error: unknown) => void) {
  const user = getAuth(firebaseApp()).currentUser;
  if (!user || user.uid !== uid) throw new Error('Account changed.');
  const token = await getIdTokenResult(user);
  const current = { authTime: Number(token.claims.auth_time), installationId: await deviceInstallationId() };
  const db = getFirestore(firebaseApp());
  const ref = doc(db, `deviceSessions/${uid}`);
  await runTransaction(db, async tx => {
    const snapshot = await tx.get(ref);
    const decision = deviceSessionDecision(snapshot.exists() ? snapshot.data() as DeviceSession : null, current);
    if (decision === 'replaced') throw new Error(DEVICE_SESSION_ENDED);
    if (decision === 'claim') tx.set(ref, { ...current, updatedAt: serverTimestamp() });
  });
  return onSnapshot(ref, snapshot => {
    if (!snapshot.metadata.fromCache && (!snapshot.exists() || deviceSessionDecision(snapshot.data() as DeviceSession, current) === 'replaced')) onEnded();
  }, onError);
}
