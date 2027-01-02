import test from 'node:test';
import assert from 'node:assert/strict';
import { createAIHandler } from './index.mjs';
import { testerRoleActive } from './tester-policy.mjs';

function harness(extra = {}) {
  const audit = [], headers = {};
  let status = 200, output;
  const res = { set(k,v) { headers[k]=v;return this; }, status(value) {status=value;return this;}, json(value){output=value;return this;} };
  const handler=createAIHandler({enabled:()=> 'true',key:()=> 'private-test-fixture',model:()=> 'test-model',authenticate:async()=>({uid:'test',email_verified:true}),reserve:async()=>{},audit:event=>audit.push(event),...extra});
  return { handler,res,audit,headers,result:()=>({status,output}) };
}
const req=input=>({method:'POST',headers:{authorization:'Bearer private-token-fixture'},body:{service:'ai-coach',input}});

test('backend tester classification requires the same explicit role and expiry rules', () => {
  assert.equal(testerRoleActive({gymcoachTester:true}),true);
  assert.equal(testerRoleActive({gymcoachTester:'true'}),false);
  assert.equal(testerRoleActive({email:'tester@example.com',role:'tester'}),false);
  assert.equal(testerRoleActive({gymcoachTester:true,gymcoachTesterUntil:1}),false);
});

test('food status never calls Gemini; only usable estimates commit scan credits', async () => {
  const original=globalThis.fetch;
  const events=[];
  const extra={membership:async()=>false,scanUpdate:async(uid,paid,action)=>{events.push(action);return {remaining:3};}};
  const foodRequest={method:'POST',headers:{authorization:'Bearer fixture'},body:{service:'vision-assistant',input:{action:'meal',consent:true,photo:null,description:'One medium bowl of rice'}}};
  try {
    globalThis.fetch=async()=>{throw new Error('Must not call provider');};
    let h=harness(extra);
    await h.handler({...foodRequest,body:{service:'scan-allowance',input:{}}},h.res);
    assert.equal(h.result().status,200); assert.deepEqual(events.splice(0),['status']);
    for(const usable of [false,true]) {
      globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({usable,summary:'Estimate',assumptions:[],items:usable?[{name:'Rice',portion:'One bowl',calories:200,protein:4,carbs:44,fat:1}]:[]})}]}}]})});
      h=harness(extra); await h.handler(foodRequest,h.res);
      assert.equal(h.result().status,200); assert.deepEqual(events.splice(0),['reserve',usable?'commit':'release']);
    }
    globalThis.fetch=async()=>({ok:false,status:500});
    h=harness(extra); await h.handler(foodRequest,h.res);
    assert.equal(h.result().status,502); assert.deepEqual(events.splice(0),['reserve','release']);
    h=harness({...extra,scanUpdate:async()=>{throw new Error('SCAN_LIMIT');}});
    await h.handler(foodRequest,h.res);assert.equal(h.result().status,429);
  } finally {globalThis.fetch=original;}
});

test('unauthorized and invalid-consent requests do not call a provider or log their body', async () => {
  const h=harness();
  await h.handler({method:'POST',headers:{},body:{}},h.res);
  assert.equal(h.result().status,401);
  await h.handler(req({action:'interpret',consent:false,goal:'private-user-text'}),h.res);
  assert.equal(h.result().status,422);
  assert.equal(h.audit.length,2);
  assert.equal(JSON.stringify(h.audit).includes('private'),false);
  assert.match(h.headers['X-Request-ID'],/^[a-f0-9-]{36}$/);
});

test('free accounts retain food trial access but cannot generate paid nutrition meal plans',async()=>{
  const h=harness({membership:async()=>false});
  const profile={age:28,gender:'male',heightCm:175,weightKg:80,targetWeightKg:75,fitnessGoal:'cutting',experienceLevel:'beginner',workoutLocation:'gym',workoutDaysPerWeek:3,sessionDurationMinutes:45,dietPreference:'omnivore',foodAllergies:[],activityLevel:'moderate',availableEquipment:['body only'],goalDescription:'Build a steady routine',healthNotes:''};
  await h.handler({method:'POST',headers:{authorization:'Bearer fixture'},body:{service:'meal-plan',input:{consent:true,profile}}},h.res);
  assert.equal(h.result().status,403);
  assert.match(h.result().output.error,/Coach Plus/);
});

test('verified responses receive safe correlated operational logs without output or secrets', async () => {
  const original=globalThis.fetch;
  globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({explanation:'private-output-text'})}]}}]})});
  try {
    const h=harness();
    // A minimal explanation request must provide the full profile, so use goal interpretation here.
    globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({fitnessGoal:'normal',explanation:'private-output-text'})}]}}]})});
    await h.handler(req({action:'interpret',consent:true,goal:'private-user-text'}),h.res);
    assert.equal(h.result().status,200);
    assert.equal(h.audit[0].requestId,h.headers['X-Request-ID']);
    assert.equal(h.audit[0].providerStatus,200);
    assert.equal(JSON.stringify(h.audit).includes('private'),false);
  } finally {globalThis.fetch=original;}
});

test('provider quota errors and malformed output fail without accepting or echoing the provider body', async () => {
  const original=globalThis.fetch;
  try {
    let h=harness();
    globalThis.fetch=async()=>({ok:false,status:429});
    await h.handler(req({action:'interpret',consent:true,goal:'A general fitness goal.'}),h.res);
    assert.equal(h.result().status,429);
    h=harness();
    globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"unexpected":"private-output-text"}'}]}}]})});
    await h.handler(req({action:'interpret',consent:true,goal:'A general fitness goal.'}),h.res);
    assert.equal(h.result().status,502);
    assert.equal(JSON.stringify(h.result()).includes('private'),false);
  } finally {globalThis.fetch=original;}
});
