import type { ReactNode } from 'react';
export function AdsProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
export function AdScreenGate(_props: { active: boolean }) {
  return null;
}
export function FreeUserAdBanner(_props: { visible: boolean; compact?: boolean }) {
  return null;
}
export function AdsPrivacyControl() {
  return null;
}
