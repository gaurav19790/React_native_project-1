import AsyncStorage from '@react-native-async-storage/async-storage';
import { AESEncryptionKey, AESSealedData, aesEncryptAsync, aesDecryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { encryptedStorage } from './encrypted-storage';

const keyName = 'gymcoach.storage-key.v1';
let keyPromise: Promise<AESEncryptionKey> | undefined;
function deviceKey() {
  if (!keyPromise) {
    keyPromise = (async () => {
      const saved = await SecureStore.getItemAsync(keyName);
      if (saved) return AESEncryptionKey.import(saved, 'hex');
      const key = await AESEncryptionKey.generate();
      await SecureStore.setItemAsync(keyName, await key.encoded('hex'), {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      return key;
    })().catch((error) => { keyPromise = undefined; throw error; });
  }
  return keyPromise;
}
const bytes = (value: string) => new TextEncoder().encode(value);
export default encryptedStorage(AsyncStorage,
  async (value, key) => {
    const sealed = await aesEncryptAsync(bytes(value), await deviceKey(), { additionalData: bytes(key) });
    return sealed.combined('base64');
  },
  async (value, key) => {
    const plaintext = await aesDecryptAsync(AESSealedData.fromCombined(value), await deviceKey(), { additionalData: bytes(key) });
    return new TextDecoder().decode(plaintext);
  },
);
