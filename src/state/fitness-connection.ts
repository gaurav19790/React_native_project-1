import type { FitnessDatabase } from '../services/firebase/firebase-fitness-service';

// Keep the outage simulation deterministic for reads and transaction retries,
// independently of the SDK's network switch.
export function guardFitnessConnection(database: FitnessDatabase, enabled: () => boolean): FitnessDatabase {
  const assertEnabled = () => {
    if (!enabled()) throw new Error('FITNESS_CONNECTION_OFFLINE');
  };
  return {
    timestamp: database.timestamp,
    read: async path => { assertEnabled(); return database.read(path); },
    transaction: async action => {
      assertEnabled();
      return database.transaction(async tx => {
        assertEnabled();
        return action({
          get: async path => { assertEnabled(); return tx.get(path); },
          set: (path, data) => { assertEnabled(); tx.set(path, data); },
          delete: path => { assertEnabled(); tx.delete(path); },
        });
      });
    },
  };
}
