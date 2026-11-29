// The evidence check: missing gates and unfinished journeys can never pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error a small Node-only helper without a type declaration
import { evaluate } from '../tools/evaluate.mjs';

test('no evidence is not a pass', () => {
  assert.ok(evaluate({ metrics: {} }, ['browse', 'checkout']).length > 0);
});

test('a journey that started but never finished is reported', () => {
  const metrics: Record<string, unknown> = {
    'journey_started{phase:measure,journey:checkout}': { values: { count: 4 } },
    'journey_completed{phase:measure,journey:checkout}': { values: { count: 3 } },
  };
  assert.ok(evaluate({ metrics }, ['checkout']).some((x: string) => x.includes('never finished')));
});

test('a switched-off gate is reported as missing evidence', () => {
  assert.ok(evaluate({ metrics: {} }, ['checkout'], ['checks{phase:measure}']).some((x: string) => x.includes('Missing threshold evidence')));
});
