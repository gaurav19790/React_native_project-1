import assert from 'node:assert/strict';
import test from 'node:test';
import { mondayFor, progressMonth, shiftProgressDate, workoutWeek } from '../../src/features/progress/workout-progress';
import type { TrainingLog } from '../../src/features/workouts/training-log';

test('progress weeks run Monday to Sunday across month/year boundaries',()=>{
  assert.equal(mondayFor('2027-01-03'),'2026-12-28');
  assert.equal(shiftProgressDate('2026-12-31',1),'2027-01-01');
  assert.throws(()=>shiftProgressDate('2026-02-31',1));
  const days=workoutWeek([],[],'2027-01-03','2027-01-03');
  assert.equal(days[0].date,'2026-12-28');assert.equal(days[6].date,'2027-01-03');
});
test('calendar alignment includes leap dates and complete seven-column rows',()=>{
  const cells=progressMonth(2028,1);
  assert.ok(cells.includes('2028-02-29'));assert.equal(cells.length%7,0);
  assert.equal(cells.findIndex(Boolean),1);
});
test('workload excludes warm-ups, keeps bodyweight/timed sets and uses completed session duration',()=>{
  const base={exerciseId:'Pushups',exerciseName:'Pushups',date:'2026-12-28',mode:'reps' as const,updatedAt:'2026-12-28T12:00:00Z'};
  const logs:TrainingLog[]=[{...base,sets:[{kind:'warmup',weightKg:20,amount:10,rir:null},{weightKg:0,amount:10,rir:2},{weightKg:10,amount:8,rir:3}]},{...base,exerciseId:'Plank',exerciseName:'Plank',mode:'seconds',sets:[{weightKg:0,amount:30,rir:null}]}];
  const sessions=[{id:'a',date:base.date,startedAt:'2026-12-28T12:00:00Z',finishedAt:'2026-12-28T12:45:00Z',effort:'Hard' as const},{id:'b',date:base.date,startedAt:'2026-12-28T13:00:00Z'}];
  const day=workoutWeek(logs,sessions,base.date,'2027-01-03')[0];
  assert.equal(day.sets,3);assert.equal(day.volume,80);assert.equal(day.timedSeconds,30);assert.equal(day.minutes,45);assert.equal(day.averageReserve,2.5);assert.deepEqual(day.efforts,['Hard']);
});
test('future and missing days do not create invented workout activity',()=>{
  const days=workoutWeek([],[],'2027-01-01','2027-01-01');
  assert.ok(days.every(day=>day.sets===0&&day.minutes===0&&day.volume===0&&day.averageReserve===null));
});
