import { useSession } from '../account/session-provider';
import { useMembership } from '../membership/membership-provider';
import { historyAccess } from './history-access';

export function useHistoryAccess(today:string,dates:string[]) {
  const {session}=useSession();
  const {status}=useMembership();
  return historyAccess(status,today,session?.user.createdAt??session?.user.created_at,dates);
}
