type Configuration = {
  platform: string;
  development: boolean;
  useTestStore: boolean;
  testApiKey?: string;
  androidApiKey?: string;
  iosApiKey?: string;
};

export function revenueCatApiKey(config: Configuration): string | null {
  if (!['android', 'ios'].includes(config.platform)) return null;
  if (config.useTestStore) {
    if (!config.development)
      throw new Error(
        'RevenueCat Test Store requires a debug development build. Use the platform SDK key for release builds.',
      );
    if (!config.testApiKey?.startsWith('test_'))
      throw new Error('Configure your RevenueCat Test Store public SDK key.');
    return config.testApiKey;
  }
  const key = config.platform === 'android' ? config.androidApiKey : config.iosApiKey;
  if (!key) return null;
  const prefix = config.platform === 'android' ? 'goog_' : 'appl_';
  if (!key.startsWith(prefix))
    throw new Error(
      'Use the platform public RevenueCat SDK key for store purchases, or enable Test Store in a debug build.',
    );
  return key;
}
