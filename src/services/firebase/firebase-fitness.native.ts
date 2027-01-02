import { disableNetwork, enableNetwork, doc, getDocFromServer, initializeFirestore, runTransaction, serverTimestamp } from '@react-native-firebase/firestore';
import { firebaseApp } from './firebase-client.native';
import { currentAccount } from '../../features/account/account-auth.native';
import { createFirebaseFitnessService, type FitnessDatabase } from './firebase-fitness-service';
import { guardFitnessConnection } from '../../state/fitness-connection';
let client: ReturnType<typeof initializeFirestore> | undefined;
let networkEnabled = true;
export const fitnessFirestore = () => client ??= initializeFirestore(firebaseApp(), { persistence: false });
const firestore = fitnessFirestore;
export async function setFitnessNetworkEnabled(enabled: boolean) {
  if (enabled) await enableNetwork(firestore()); else await disableNetwork(firestore());
  networkEnabled = enabled;
}
function database(): FitnessDatabase {
  // Offline health data is kept by our encrypted cache, not a second SDK disk cache.
  const db = firestore();
  return {
    read: async (path) => { const data = await getDocFromServer(doc(db, path)); return data.exists() ? data.data()! : null; },
    transaction: (action) => runTransaction(db, (tx) => action({
      get: async (path) => { const data = await tx.get(doc(db, path)); return data.exists() ? data.data()! : null; },
      set: (path, data) => { tx.set(doc(db, path), data); }, delete: (path) => { tx.delete(doc(db, path)); },
    })),
    timestamp: serverTimestamp,
  };
}
export const firebaseFitness = () => createFirebaseFitnessService(guardFitnessConnection(database(), () => networkEnabled), currentAccount);
