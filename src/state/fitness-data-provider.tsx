import { useFitnessStore } from './use-fitness-store';
import { FitnessDataContext } from './fitness-context';
import { useSession } from '../features/account/session-provider';

export default function FitnessDataProvider({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  return (
    <BoundStore key={session?.user.id ?? 'guest'} userId={session?.user.id}>
      {children}
    </BoundStore>
  );
}
function BoundStore({ userId, children }: { userId?: string; children: React.ReactNode }) {
  const store = useFitnessStore(userId);
  return <FitnessDataContext.Provider value={store}>{children}</FitnessDataContext.Provider>;
}
