// The pre-flight checklist and the workload builder, tested without k6.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildConfig } from '../src/framework/config/validation.ts';
import { createWorkload } from '../src/framework/config/workloads.ts';
import { createThresholds } from '../src/framework/config/thresholds.ts';
import { suite } from '../src/suites/slowshop/definition.ts';
import type { Slo, TargetConfig } from '../src/framework/config/types.ts';

const local: TargetConfig = { name: 'local', production: false, apps: { slowshop: 'http://localhost:8081' },
  allowedOrigins: ['http://localhost:8081'], timeoutMs: 5000, maxRate: 100, maxVUs: 200 };
const slo: Slo = { httpFailureRate: 0.01, journeyFailureRate: 0.01, journeyP95Ms: 400, journeyP99Ms: 800,
  endpointP95Ms: 150, endpointP99Ms: 300, minimumSamples: 50 };

test('a typo, a bad number or an unknown host stop the run before any request', () => {
  assert.throws(() => buildConfig(local, 'slowshop', { WORKLOAD: 'lod' }), /Unknown WORKLOAD/);
  assert.throws(() => buildConfig(local, 'slowshop', { RATE: 'ten' }), /whole number/);
  assert.throws(() => buildConfig(local, 'slowshop', { TARGET_URL: 'http://payments.internal:8081' }), /approved list/);
  assert.throws(() => buildConfig(local, 'slowshop', { RATE: '500' }), /Over budget/);
});

test('production allows only an explicitly enabled smoke run', () => {
  const prod = { ...local, production: true };
  assert.throws(() => buildConfig(prod, 'slowshop', {}), /Production/);
  assert.throws(() => buildConfig(prod, 'slowshop', { ALLOW_PRODUCTION: 'true', WORKLOAD: 'load' }), /Production/);
});

test('ten journeys a second become seven browse and three checkout', () => {
  const s = createWorkload(buildConfig(local, 'slowshop', { WORKLOAD: 'load', RATE: '10' }), suite);
  assert.equal((s.browse as { rate: number }).rate, 7);
  assert.equal((s.checkout as { rate: number }).rate, 3);
  assert.equal(s.checkout!.startTime, '15s');
  assert.ok(s.checkout_warmup);
});

test('every profile builds, and soak measures for two hours', () => {
  for (const workload of ['smoke', 'load', 'stress', 'spike', 'soak']) {
    const s = createWorkload(buildConfig(local, 'slowshop', { WORKLOAD: workload }), suite);
    assert.ok(s.checkout);
    if (workload === 'soak') assert.equal((s.checkout as { duration: string }).duration, '2h');
  }
});

test('smoke has evidence gates but no tail-latency gate', () => {
  const smoke = createThresholds(slo, 'smoke', suite);
  const load = createThresholds(slo, 'load', suite);
  assert.equal(smoke['journey_duration{phase:measure,journey:checkout}'], undefined);
  assert.deepEqual(load['journey_duration{phase:measure,journey:checkout}'], ['p(95)<400', 'p(99)<800']);
  assert.deepEqual(load['dropped_iterations{phase:measure}'], ['count==0']);
});
