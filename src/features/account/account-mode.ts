import { isFoundationProbe, isSandboxUI } from '../../config/foundation-mode';
export const FIREBASE_ACCOUNTS = process.env.EXPO_PUBLIC_ACCOUNT_BACKEND === 'firebase' &&
  !isFoundationProbe && !isSandboxUI;
