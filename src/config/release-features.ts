import { releasePolicy } from './release-policy';
export const RELEASE_FEATURES = releasePolicy(process.env.EXPO_PUBLIC_RELEASE_MODE);
