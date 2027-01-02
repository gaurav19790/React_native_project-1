import { disableNetwork, enableNetwork, doc, getDocFromServer, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore';
import { firebaseApp } from './firebase-client';
import { currentAccount } from '../../features/account/account-auth';
import { createFirebaseFitnessService, type FitnessDatabase } from './firebase-fitness-service';
import { guardFitnessConnection } from '../../state/fitness-connection';
let networkEnabled = true;
export async function setFitnessNetworkEnabled(enabled: boolean) {
  const db = getFirestore(firebaseApp());
  if (enabled) await enableNetwork(db); else await disableNetwork(db);
  networkEnabled = enabled;
}
function database(): FitnessDatabase {
  const db = getFirestore(firebaseApp());
  return {
    read: async (path) => { const data = await getDocFromServer(doc(db, path)); return data.exists() ? data.data() : null; },
    transaction: (action) => runTransaction(db, (tx) => action({
      get: async (path) => { const data = await tx.get(doc(db, path)); return data.exists() ? data.data() : null; },
      set: (path, data) => { tx.set(doc(db, path), data); }, delete: (path) => { tx.delete(doc(db, path)); },
    })),
    timestamp: serverTimestamp,
  };
}
export const firebaseFitness = () => createFirebaseFitnessService(guardFitnessConnection(database(), () => networkEnabled), currentAccount);
