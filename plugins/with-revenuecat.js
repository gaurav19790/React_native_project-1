const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

// Keep the purchase activity available when Play redirects to a banking app.
module.exports = function withRevenueCat(config) {
  return withAndroidManifest(config, (mod) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(mod.modResults);
    activity.$['android:launchMode'] = 'singleTop';
    return mod;
  });
};
