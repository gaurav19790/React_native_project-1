import { randomUUID } from 'expo-crypto';
import storage from '../../services/storage/device-storage';
let pending: Promise<string> | undefined;
export function deviceInstallationId() {
  return pending ??= (async () => {
    const key = 'gymcoach:device-session-installation:v1';
    const existing = await storage.getItem(key);
    if (existing) return existing;
    const id = randomUUID();
    await storage.setItem(key, id);
    return id;
  })().catch(error => { pending = undefined; throw error; });
}
