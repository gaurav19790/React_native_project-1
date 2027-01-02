import test from 'node:test';
import assert from 'node:assert/strict';
import { scanLedger, scanPeriod, verifiedScanMembership } from './scan-allowance.mjs';

const now = Date.parse('2026-12-10T12:00:00Z');
function successful(state, paid, id, time = now) {
  const held = scanLedger(state, paid, time, 'reserve', id);
  return scanLedger(held.state, paid, time + 1000, 'commit', id);
}
test('free shares three successes, failures release, pending requests cannot oversubscribe', () => {
  let state;
  for (let i=0;i<2;i++) state=successful(state,false,`ok${i}`).state;
  let next=scanLedger(state,false,now,'reserve','failure');
  assert.throws(()=>scanLedger(next.state,false,now,'reserve','concurrent'), /SCAN_LIMIT/);
  state=scanLedger(next.state,false,now,'release','failure').state;
  next=successful(state,false,'third');
  assert.equal(next.allowance.used,3); assert.equal(next.allowance.remaining,0);
  assert.throws(()=>scanLedger(next.state,false,now,'reserve','fourth'),/SCAN_LIMIT/);
});
test('paid has ten successes daily; switching tiers cannot clear either counter', () => {
  let state;
  for(let i=0;i<10;i++) state=successful(state,true,`ok${i}`).state;
  assert.equal(scanLedger(state,true,now).allowance.remaining,0);
  assert.equal(scanLedger(state,false,now).allowance.remaining,0);
  assert.equal(scanLedger(state,true,now+86400000).allowance.remaining,10);
  assert.equal(scanLedger(state,false,now+86400000).allowance.remaining,0);
});
test('India midnight resets daily/monthly and abandoned reservations expire', () => {
  const before=Date.parse('2026-12-31T18:29:59Z'), after=before+1000;
  assert.equal(scanPeriod(before).month,'2026-12'); assert.equal(scanPeriod(after).month,'2027-01');
  assert.equal(scanPeriod(before).nextMonth,after);
  let state=successful(undefined,false,'ok',before-5000).state;
  assert.equal(scanLedger(state,false,after).allowance.used,0);
  state=scanLedger(undefined,false,now,'reserve','abandoned').state;
  assert.equal(scanLedger(state,false,now+120001).allowance.remaining,3);
  assert.throws(()=>scanLedger(state,false,now+120001,'commit','abandoned'),/SCAN_BUSY/);
});
test('membership only accepts verified active coach_plus and fails closed on outages', async () => {
  const original=globalThis.fetch;
  try {
    await assert.rejects(()=>verifiedScanMembership('uid',''),/MEMBERSHIP_UNAVAILABLE/);
    globalThis.fetch=async()=>({ok:false});
    await assert.rejects(()=>verifiedScanMembership('uid','fixture'),/MEMBERSHIP_UNAVAILABLE/);
    for(const [entitlement,expected] of [[undefined,false],[{expires_date:null},false],[{expires_date:'2020-01-01'},false],[{expires_date:'2030-01-01',product_identifier:'monthly'},true]]) {
      globalThis.fetch=async()=>({ok:true,json:async()=>({subscriber:{entitlements:{coach_plus:entitlement},subscriptions:{monthly:{expires_date:'2030-01-01',is_sandbox:false}}}})});
      assert.equal(await verifiedScanMembership('uid','fixture',now),expected);
    }
    globalThis.fetch=async()=>({ok:true,json:async()=>({subscriber:{entitlements:{coach_plus:{expires_date:'2030-01-01',product_identifier:'monthly'}},subscriptions:{monthly:{expires_date:'2030-01-01',is_sandbox:true}}}})});
    assert.equal(await verifiedScanMembership('uid','fixture',now),false);
    assert.equal(await verifiedScanMembership('uid','fixture',now,true),true);
  } finally {globalThis.fetch=original;}
});
