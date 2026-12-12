import Constants from 'expo-constants';
import { foundationProbeEnabled, sandboxUiEnabled, stagingAppEnabled } from './foundation-policy';

export const isFoundationProbe = foundationProbeEnabled(Constants.expoConfig?.extra?.firebaseFoundation);
export const isSandboxUI = sandboxUiEnabled(Constants.expoConfig?.extra?.firebaseFoundation);
export const isStagingApp = stagingAppEnabled(Constants.expoConfig?.extra?.firebaseFoundation);
