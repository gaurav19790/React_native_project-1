const foundation = require('./firebase/foundation.json');
const webConfigs = require('./firebase/config/web.json');

module.exports = ({ config }) => {
  const base = config;
  const environment = process.env.GYMCOACH_FIREBASE_ENV ?? 'production';
  const selected = foundation.environments[environment];
  if (!selected) throw new Error('GYMCOACH_FIREBASE_ENV must be staging or production.');
  const sandboxUI = process.env.GYMCOACH_SANDBOX_UI === '1';
  const stagingApp = process.env.GYMCOACH_STAGING_APP === '1';
  if (process.env.EXPO_PUBLIC_STAGING_TEST_CONTROLS === 'true' && !stagingApp)
    throw new Error('Test controls require the isolated staging customer app.');
  if ((process.env.GYMCOACH_FOUNDATION_CHECK === '1' || sandboxUI || stagingApp) && environment !== 'staging')
    throw new Error('Foundation probes are restricted to staging.');
  const probe = process.env.GYMCOACH_FOUNDATION_CHECK === '1';
  const fixture = probe || sandboxUI || stagingApp;
  const androidPackage = fixture ? `${foundation.androidPackage}.foundation` : foundation.androidPackage;
  const googleServicesFile = `./firebase/config/${fixture ? 'foundation' : environment}.google-services.json`;
  const sdk = require(googleServicesFile);
  if (webConfigs[environment]?.projectId !== selected.projectId)
    throw new Error('Firebase web configuration does not match the selected project.');
  if (sdk.project_info.project_id !== selected.projectId ||
      !sdk.client.some((client) => client.client_info.android_client_info.package_name === androidPackage))
    throw new Error('Firebase configuration does not match the selected project and Android package.');
  // Phone-only fixtures do not need additional emulator/32-bit native builds.
  const basePlugins = base.plugins.map((plugin) => fixture && Array.isArray(plugin) && plugin[0] === 'expo-build-properties'
    ? [plugin[0], { ...plugin[1], android: { ...plugin[1].android, buildArchs: ['arm64-v8a'] } }]
    : plugin);
  return {
    ...base,
    name: fixture ? 'GymCoach Test' : base.name,
    android: { ...base.android, package: androidPackage, googleServicesFile, ...(fixture ? { versionCode: 1 } : {}) },
    plugins: [...basePlugins, '@react-native-firebase/app', '@react-native-firebase/auth', '@react-native-google-signin/google-signin',
      '@react-native-firebase/crashlytics', '@react-native-firebase/app-check'],
    extra: {
      ...base.extra,
      firebaseFoundation: {
        environment, projectId: selected.projectId,
        probe,
        sandboxUI,
        stagingApp,
      },
      firebaseAccount: {
        projectId: selected.projectId,
        web: webConfigs[environment],
        googleWebClientId: sdk.client.flatMap((client) => client.oauth_client ?? [])
          .find((client) => client.client_type === 3)?.client_id,
      },
    },
  };
};
