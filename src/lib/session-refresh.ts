import { invalidAccountSession } from './session-policy';
export function createSessionRefreshGate() {
  let observed = false;
  let version = 0;
  return {
    observe() {
      observed = true;
      version++;
    },
    reset() {
      observed = false;
      version++;
    },
    ticket() {
      return observed ? version : null;
    },
    current(ticket: number | null) {
      return observed && ticket !== null && ticket === version;
    },
  };
}
export async function refreshObservedAccount<T>(
  gate: ReturnType<typeof createSessionRefreshGate>,
  read: () => Promise<T>,
  accept: (user: T) => void,
  invalidate: () => Promise<void>,
) {
  const ticket = gate.ticket();
  if (ticket === null) return;
  try {
    const user = await read();
    if (gate.current(ticket)) accept(user);
  } catch (error) {
    if (!gate.current(ticket)) return;
    if (!invalidAccountSession(error)) throw error;
    await invalidate();
  }
}
