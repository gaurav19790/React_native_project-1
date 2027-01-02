import { getLocalDateKey } from '../../data/default-profile';
import { hasPremiumAccess } from '../membership/feature-access';
import type { MembershipStatus } from '../membership/membership';
import { shiftProgressDate } from './workout-progress';

const validDay = (value:string) => {
  try { return /^\d{4}-\d{2}-\d{2}$/.test(value) && shiftProgressDate(value,0)===value; }
  catch { return false; }
};
export function historyAccess(status:MembershipStatus,today:string,createdAt:string|undefined,dates:string[]) {
  const timestamp=createdAt?new Date(createdAt):null;
  const accountDate=timestamp&&Number.isFinite(timestamp.getTime())?getLocalDateKey(timestamp):null;
  const joined=accountDate&&accountDate<=today?accountDate:null;
  const earliestSaved=dates.filter(date=>validDay(date)&&date<=today).sort()[0];
  const earliest=earliestSaved??today;
  const origin=joined??earliest;
  const premium=hasPremiumAccess(status);
  const cutoff=shiftProgressDate(today,-6);
  const start=premium?origin:origin>cutoff?origin:cutoff;
  return {start,end:today,origin,joined,premium,hasRecords:Boolean(earliestSaved),
    contains:(date:string)=>validDay(date)&&date>=start&&date<=today,
    clamp:(date:string)=>date<start?start:date>today?today:date};
}
export type HistoryAccess=ReturnType<typeof historyAccess>;
