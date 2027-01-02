export type DeviceSession = { authTime: number; installationId: string };
export function deviceSessionDecision(previous: DeviceSession | null, current: DeviceSession) {
  if (!Number.isInteger(current.authTime) || current.authTime <= 0 || !current.installationId)
    throw new Error('Invalid device session. Sign in again.');
  if (!previous || current.authTime > previous.authTime) return 'claim' as const;
  if (current.authTime === previous.authTime && current.installationId === previous.installationId)
    return 'resume' as const;
  return 'replaced' as const;
}
export const DEVICE_SESSION_ENDED = 'This account was signed in on another device. Sign in again to use this phone.';
