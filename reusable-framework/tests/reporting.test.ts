import { test } from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Small Node-only CLI helper has no declaration file.
import { evaluate } from '../tools/evaluate.mjs';
test('missing evidence and incomplete journeys cannot produce a pass',()=>{
  assert.ok(evaluate({metrics:{}},['browse','checkout']).length>0);
  const metrics:Record<string,unknown>={};
  for(const j of ['browse','checkout']) {
    metrics[`journey_started{phase:measure,journey:${j}}`]={values:{count:4}};
    metrics[`journey_completed{phase:measure,journey:${j}}`]={values:{count:j==='checkout'?3:4}};
  }
  assert.ok(evaluate({metrics},['browse','checkout']).some((x:string)=>x.includes('incomplete')));
});

test('disabled thresholds cannot turn into a green release gate',()=>{
  assert.ok(evaluate({metrics:{}},['checkout'],['checks{phase:measure}'])
    .some((x:string)=>x.includes('Missing threshold evidence')));
});
