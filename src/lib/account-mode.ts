import { isFoundationProbe, isSandboxUI } from './foundation-mode';
export const FIREBASE_ACCOUNTS = process.env.EXPO_PUBLIC_ACCOUNT_BACKEND === 'firebase' &&
  !isFoundationProbe && !isSandboxUI;
