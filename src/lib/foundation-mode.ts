import Constants from 'expo-constants';
import { foundationProbeEnabled } from './foundation-policy';

export const isFoundationProbe = foundationProbeEnabled(Constants.expoConfig?.extra?.firebaseFoundation);
