const { withAndroidManifest, withInfoPlist } = require('expo/config-plugins');
module.exports = config => {
  config = withAndroidManifest(config, mod => {
    const app = mod.modResults.manifest.application[0];
    const flags = { firebase_analytics_collection_enabled: 'false', google_analytics_automatic_screen_reporting_enabled: 'false', google_analytics_adid_collection_enabled: 'false', google_analytics_default_allow_ad_personalization_signals: 'false' };
    const entries = app['meta-data'] ?? [];
    app['meta-data'] = entries.filter(e => !(e.$['android:name'] in flags));
    for (const [name, value] of Object.entries(flags)) app['meta-data'].push({ $: { 'android:name': name, 'android:value': value, 'tools:replace': 'android:value' } });
    return mod;
  });
  return withInfoPlist(config, mod => {
    Object.assign(mod.modResults, { FIREBASE_ANALYTICS_COLLECTION_ENABLED: false, FirebaseAutomaticScreenReportingEnabled: false, GOOGLE_ANALYTICS_IDFA_COLLECTION_ENABLED: false, GOOGLE_ANALYTICS_DEFAULT_ALLOW_AD_PERSONALIZATION_SIGNALS: false });
    return mod;
  });
};
