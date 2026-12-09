const base = require('./app.json').expo;
const foundation = require('./firebase/foundation.json');

module.exports = () => {
  const environment = process.env.GYMCOACH_FIREBASE_ENV ?? 'production';
  const selected = foundation.environments[environment];
  if (!selected) throw new Error('GYMCOACH_FIREBASE_ENV must be staging or production.');
  if (process.env.GYMCOACH_FOUNDATION_CHECK === '1' && environment !== 'staging')
    throw new Error('Foundation probes are restricted to staging.');
  const probe = process.env.GYMCOACH_FOUNDATION_CHECK === '1';
  const androidPackage = probe ? `${foundation.androidPackage}.foundation` : foundation.androidPackage;
  const googleServicesFile = `./firebase/config/${probe ? 'foundation' : environment}.google-services.json`;
  const sdk = require(googleServicesFile);
  if (sdk.project_info.project_id !== selected.projectId ||
      !sdk.client.some((client) => client.client_info.android_client_info.package_name === androidPackage))
    throw new Error('Firebase configuration does not match the selected project and Android package.');
  return {
    ...base,
    name: probe ? 'GymCoach Foundation' : base.name,
    android: { ...base.android, package: androidPackage, googleServicesFile, ...(probe ? { versionCode: 1 } : {}) },
    plugins: [...base.plugins, '@react-native-firebase/app', '@react-native-firebase/auth'],
    extra: {
      ...base.extra,
      firebaseFoundation: {
        environment, projectId: selected.projectId,
        probe,
      },
    },
  };
};
