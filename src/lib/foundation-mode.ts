import Constants from 'expo-constants';
import { foundationProbeEnabled, sandboxUiEnabled } from './foundation-policy';

export const isFoundationProbe = foundationProbeEnabled(Constants.expoConfig?.extra?.firebaseFoundation);
export const isSandboxUI = sandboxUiEnabled(Constants.expoConfig?.extra?.firebaseFoundation);
