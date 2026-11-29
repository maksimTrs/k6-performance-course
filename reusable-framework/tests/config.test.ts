import { suite } from '../src/suites/commerce/definition.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildConfig } from '../src/framework/config/validation.ts';
import { createWorkload } from '../src/framework/config/workloads.ts';
import { createThresholds } from '../src/framework/config/thresholds.ts';
import type { TargetConfig, Slo } from '../src/framework/config/types.ts';
const target:TargetConfig={name:'local',baseUrl:'http://127.0.0.1:3000',tokenUrl:'http://127.0.0.1:3000/oauth/token',
  allowedOrigins:['http://127.0.0.1:3000'],production:false,timeoutMs:5000,clientId:'demo',authMode:'oauth2',maxRate:100,maxVUs:100};
const env={CLIENT_SECRET:'secret'};
test('invalid profile, non-finite rate, and unlisted target fail before network traffic',()=>{
  assert.throws(()=>buildConfig(target,{...env,WORKLOAD:'typo'}),/WORKLOAD/);
  assert.throws(()=>buildConfig(target,{...env,RATE:'Infinity'}),/integer/);
  assert.throws(()=>buildConfig(target,{...env,BASE_URL:'http://other.test'}),/allowlisted/);
});
test('production requires explicit opt-in and rejects stress',()=>{
  const prod={...target,production:true};
  assert.throws(()=>buildConfig(prod,env),/Production/);
  assert.throws(()=>buildConfig(prod,{...env,ALLOW_PRODUCTION:'true',WORKLOAD:'stress'}),/Production/);
});
test('all five profiles compile and soak has two-hour measurement window',()=>{
  for(const workload of ['smoke','load','stress','spike','soak']) {
    const cfg=buildConfig(target,{...env,WORKLOAD:workload});
    const scenarios=createWorkload(cfg,suite);assert.ok(scenarios.checkout);
    if(workload==='soak') assert.equal((scenarios.checkout as {duration:string}).duration,'2h');
    if(workload==='load') assert.equal(scenarios.checkout.startTime,'15s');
  }
});
test('peak rate is budgeted; a spike cannot bypass the base-rate cap',()=>{
  const cfg=buildConfig(target,{...env,WORKLOAD:'spike',RATE:'30'});
  assert.throws(()=>createWorkload(cfg,suite),/Peak/);
});
test('smoke has coverage gates but no misleading tail-latency gate',()=>{
  const slo:Slo={httpFailureRate:.01,journeyFailureRate:.01,journeyP95Ms:1500,journeyP99Ms:2500,endpointP95Ms:500,endpointP99Ms:1000,minimumSamples:50};
  const smoke=createThresholds(slo,'smoke',suite);const load=createThresholds(slo,'load',suite);
  assert.equal(smoke['journey_duration{phase:measure,journey:checkout}'],undefined);
  assert.ok(load['journey_duration{phase:measure,journey:checkout}']);
  assert.deepEqual(load['dropped_iterations{phase:measure}'],['count==0']);
});

test('framework accepts another suite without knowing its domain',()=>{
  const cfg=buildConfig(target,{...env,WORKLOAD:'load'});
  const scenarios=createWorkload(cfg,{name:'billing',journeys:[{name:'invoice',exec:'invoice',weight:1}],endpoints:['post_invoice']});
  assert.ok(scenarios.invoice);assert.equal(scenarios.checkout,undefined);
});
