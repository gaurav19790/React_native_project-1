import { createContext, useContext } from 'react';
import type { AccountSession } from '../lib/account-types';
export const SessionContext = createContext<{
  session: AccountSession | null; loading: boolean; demo: boolean; authError: string;
  verificationEmail: string | null; setDemo: (value: boolean) => void; reloadAccount: () => Promise<void>;
}>({ session: null, loading: true, demo: false, authError: '', verificationEmail: null,
  setDemo: () => {}, reloadAccount: async () => {} });
export const useSession = () => useContext(SessionContext);
