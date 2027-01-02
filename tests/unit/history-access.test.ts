import test from 'node:test';
import assert from 'node:assert/strict';
import { historyAccess } from '../../src/features/progress/history-access';

test('free and unknown membership expose exactly seven inclusive calendar dates',()=>{
  for(const status of ['free','unknown'] as const){
    const access=historyAccess(status,'2027-01-03','2026-01-01T12:00:00Z',['2026-02-01']);
    assert.equal(access.start,'2026-12-28');assert.equal(access.contains('2026-12-27'),false);
    assert.equal(access.contains('2026-12-28'),true);assert.equal(access.contains('2027-01-03'),true);
    assert.equal(access.contains('2027-01-04'),false);assert.equal(access.contains('2027-02-31'),false);
    assert.equal(access.clamp('2026-01-01'),'2026-12-28');
  }
});
test('paid/tester can browse from account creation without a 30/90-day ceiling',()=>{
  for(const status of ['paid','tester'] as const){
    const access=historyAccess(status,'2027-01-03','2026-01-01T12:00:00Z',['2025-01-01','2026-05-02']);
    assert.equal(access.start,'2026-01-01');assert.equal(access.contains('2026-01-01'),true);
    assert.equal(access.contains('2025-12-31'),false);assert.equal(access.contains('2027-01-04'),false);
  }
});
test('new users never navigate before joining; missing metadata uses actual earliest record',()=>{
  const fresh=historyAccess('free','2027-01-03','2027-01-02T12:00:00Z',[]);
  assert.equal(fresh.start,'2027-01-02');assert.equal(fresh.joined,'2027-01-02');
  const legacy=historyAccess('paid','2027-01-03','invalid',['2026-12-01','2026-02-31','2027-01-01','2028-01-01']);
  assert.equal(legacy.start,'2026-12-01');assert.equal(legacy.joined,null);
  const empty=historyAccess('paid','2027-01-03',undefined,[]);
  assert.equal(empty.start,'2027-01-03');assert.equal(empty.joined,null);
});
test('downgrading or midnight changes the accessible window without deleting records',()=>{
  const dates=['2026-01-01','2026-12-28'];
  const before=JSON.stringify(dates);
  assert.equal(historyAccess('paid','2027-01-03',undefined,dates).contains(dates[0]),true);
  assert.equal(historyAccess('free','2027-01-03',undefined,dates).contains(dates[0]),false);
  assert.equal(historyAccess('free','2027-01-04',undefined,dates).contains(dates[1]),false);
  assert.equal(JSON.stringify(dates),before);
});
