import { getLocalDateKey } from '../../data/default-profile';
import { summarizeTraining, type TrainingLog } from '../workouts/training-log';
import type { WorkoutSession } from '../workouts/workout-session';

export function shiftProgressDate(key: string, days: number) {
  const [y,m,d]=key.split('-').map(Number);
  const date=new Date(y,m-1,d,12);
  if(getLocalDateKey(date)!==key) throw new Error('Choose a valid date.');
  date.setDate(date.getDate()+days);
  return getLocalDateKey(date);
}
export function mondayFor(key: string) {
  const weekday=new Date(key+'T12:00:00').getDay();
  return shiftProgressDate(key,-((weekday+6)%7));
}
export function progressMonth(year: number, month: number) {
  const start=new Date(year,month,1,12);
  const blanks=(start.getDay()+6)%7;
  const count=new Date(year,month+1,0,12).getDate();
  const cells:(string|null)[]=Array(blanks).fill(null);
  for(let d=1;d<=count;d++) cells.push(getLocalDateKey(new Date(year,month,d,12)));
  while(cells.length%7) cells.push(null);
  return cells;
}
export function workoutWeek(logs: TrainingLog[], sessions: WorkoutSession[], selected: string, today: string) {
  const start=mondayFor(selected);
  return Array.from({length:7},(_,i)=>{
    const date=shiftProgressDate(start,i);
    const entries=date<=today?logs.filter(log=>log.date===date):[];
    const completed=date<=today?sessions.filter(session=>session.date===date&&session.finishedAt):[];
    let sets=0, volume=0, timedSeconds=0;
    const reserve:number[]=[];
    for(const log of entries){
      const summary=summarizeTraining(log); sets+=summary.workingSets;
      volume+=summary.externalVolumeKg??0;
      if(log.mode==='seconds') timedSeconds+=summary.totalAmount;
      for(const set of log.sets) if(set.kind!=='warmup'&&log.mode==='reps'&&typeof set.rir==='number') reserve.push(set.rir);
    }
    const minutes=completed.reduce((sum,session)=>{
      const elapsed=Date.parse(session.finishedAt!)-Date.parse(session.startedAt);
      return sum+(Number.isFinite(elapsed)&&elapsed>=0?elapsed/60000:0);
    },0);
    return {date,logs:entries,sets,volume:Math.round(volume*100)/100,minutes:Math.round(minutes*10)/10,timedSeconds,
      efforts:[...new Set(completed.flatMap(session=>session.effort?[session.effort]:[]))],
      averageReserve:reserve.length?Math.round(reserve.reduce((a,b)=>a+b,0)/reserve.length*10)/10:null,ratedSets:reserve.length};
  });
}
