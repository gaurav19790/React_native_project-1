type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<unknown>;
  removeItem(key: string): Promise<unknown>;
};

// Commit ciphertext before removing a legacy value. Fail closed on decryption
// errors: falling back to an old plaintext session could restore revoked state.
export function encryptedStorage(
  storage: Storage,
  seal: (value: string, key: string) => Promise<string>,
  open: (value: string, key: string) => Promise<string>,
) {
  const queues = new Map<string, Promise<unknown>>();
  function serial<T>(key: string, work: () => Promise<T>): Promise<T> {
    const result = (queues.get(key) ?? Promise.resolve()).catch(() => {}).then(work);
    queues.set(key, result);
    void result.finally(() => {
      if (queues.get(key) === result) queues.delete(key);
    }).catch(() => {});
    return result;
  }
  const encryptedKey = (key: string) => `gymcoach:encrypted:v1:${key}`;
  const adapter = {
    getItem: (key: string) => serial(key, async () => {
      const encrypted = await storage.getItem(encryptedKey(key));
      if (encrypted !== null) {
        const value = await open(encrypted, key);
        await storage.removeItem(key);
        return value;
      }
      const legacy = await storage.getItem(key);
      if (legacy === null) return null;
      await storage.setItem(encryptedKey(key), await seal(legacy, key));
      await storage.removeItem(key);
      return legacy;
    }),
    setItem: (key: string, value: string) => serial(key, async () => {
      await storage.setItem(encryptedKey(key), await seal(value, key));
      await storage.removeItem(key);
    }),
    removeItem: (key: string) => serial(key, async () => {
      // Remove legacy first so an interrupted deletion cannot resurrect it.
      await storage.removeItem(key);
      await storage.removeItem(encryptedKey(key));
    }),
    multiRemove: async (keys: readonly string[]) => {
      await Promise.all(keys.map((key) => adapter.removeItem(key)));
    },
  };
  return adapter;
}
