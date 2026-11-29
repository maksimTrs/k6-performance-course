// --- keep
// Shared helpers for the bottleneck lab. Not typed on camera.
import http from 'k6/http';

export const BASE = __ENV.BASE_URL || 'http://localhost:8081';
export const JSON_HEADERS = { 'Content-Type': 'application/json' };
export const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// Log in COUNT seeded users once (in setup) and return their tokens.
// Seeded users are user1@example.test ... user50000@example.test, password Passw0rd!
export function loginUsers(count, firstUser = 2000) {
  const tokens = [];
  for (let i = 0; i < count; i++) {
    const res = http.post(`${BASE}/api/auth/login`,
      JSON.stringify({ email: `user${firstUser + i}@example.test`, password: 'Passw0rd!' }),
      { headers: JSON_HEADERS, tags: { name: 'setup login' } });
    if (res.status !== 200) throw new Error(`login failed for user${firstUser + i}: ${res.status}`);
    tokens.push(res.json('token'));
  }
  return tokens;
}

// The Authorization header for the current VU.
export function authFor(tokens, vu) {
  return { Authorization: `Bearer ${tokens[(vu - 1) % tokens.length]}` };
}

// One open-model scenario: RATE requests per second for DURATION.
// Open model on purpose: a closed model (fixed VUs) slows down together with
// the server and hides the problem ("coordinated omission").
export function steady(rate, duration, maxVUs) {
  return {
    executor: 'constant-arrival-rate',
    rate,
    timeUnit: '1s',
    duration,
    preAllocatedVUs: Math.min(maxVUs || rate, 50),
    maxVUs: maxVUs || rate * 4,
  };
}
