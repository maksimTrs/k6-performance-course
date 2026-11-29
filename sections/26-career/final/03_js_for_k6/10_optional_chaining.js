// JavaScript for k6: optional chaining (?.) and nullish defaults (??).
// Run: k6 run 10_optional_chaining.js
import http from 'k6/http';
import { check } from 'k6';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 1, iterations: 1 };
const BASE_URL = 'http://localhost:3333';

// ---
// Parse a body without throwing: at load, some responses are error pages.
// Returning null gives the caller one simple thing to test.
function safeJson(res) {
  try {
    return res.json();
  } catch (_) {
    return null;
  }
}

export default function () {
  // ---
  // A request with no token: QuickPizza answers 401 and the body has no pizza.
  // Under load the same thing happens with 429, 500 and 503.
  const denied = http.post(`${BASE_URL}/api/pizza`, JSON.stringify({}),
    { headers: { 'Content-Type': 'application/json' } });
  const body = safeJson(denied);
  console.log('status', denied.status, 'body', JSON.stringify(body));

  // ---
  // ?. stops and gives undefined when the thing on its left is null or undefined.
  // Without it, body.pizza.name throws "cannot read property of undefined"
  // and the iteration dies before your check can report the real problem.
  const name = body?.pizza?.name;
  const firstIngredient = body?.pizza?.ingredients?.[0]?.name;
  console.log('name:', name, '| first ingredient:', firstIngredient);

  // ---
  // ?? supplies a default only for null or undefined.
  // || also replaces 0, '' and false, which are often real values:
  // a retry count of 0 or a think time of 0 must stay 0.
  const retries = 0;
  console.log('?? keeps zero:', retries ?? 3, '| || loses it:', retries || 3);
  const thinkTime = Number(__ENV.THINK_TIME ?? 1);
  const label = name ?? '(no pizza)';
  console.log('think time:', thinkTime, '| label:', label);

  // ---
  // Checks should be written the same way: a check that throws is not a
  // failed check, it is a script exception and is not counted in the rate.
  check(denied, {
    'has a pizza name': (r) => safeJson(r)?.pizza?.name !== undefined,
  });

  // ---
  // The same code path with a valid token: every step now has a value.
  const ok = http.post(`${BASE_URL}/api/pizza`, JSON.stringify({ maxCaloriesPerSlice: 1000 }),
    { headers: { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' } });
  console.log('with token:', safeJson(ok)?.pizza?.name ?? '(no pizza)');
}
