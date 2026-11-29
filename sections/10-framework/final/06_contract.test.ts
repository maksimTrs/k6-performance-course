// Companion of the bundling lesson: the test that needs an npm package.
// It is not run directly: `k6 run 06_contract.test.ts` fails on the zod import.
// Build it with `node 06_bundling.mjs`, then run dist/06_contract.test.js.

// --- keep
// Already in the start file. Not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
// ---
// The import that plain k6 cannot do. zod validates data at RUN time.
// TypeScript types cannot do that: they are removed before the test starts,
// so a type can never notice that the server changed its answer.
import { z } from 'zod';

// --- keep
// A local import. The bundler follows it too and copies that file into the bundle.
import { baseUrl } from '../../../framework/config/environments.ts';

export const options = { vus: 1, iterations: 5, thresholds: { checks: ['rate==1'] } };

// ---
// A schema is the contract, written as code: which fields, which types,
// which limits. This is a CONTRACT test. It asks "is the answer still
// shaped the way my load test expects?" Run it first; a load test against
// a changed API produces numbers that mean nothing.
const Recommendation = z.object({
  pizza: z.object({
    id: z.number().int().positive(),
    name: z.string().min(1).max(64),
    ingredients: z.array(z.object({ ID: z.number(), name: z.string(), vegetarian: z.boolean() })).min(1),
    tool: z.string(),
  }),
  calories: z.number().int().positive(),
  vegetarian: z.boolean(),
});

// ---
// safeParse never throws. It returns success true or false, and on
// failure the exact path of the field that broke the contract.
export default function (): void {
  const res = http.post(`${baseUrl('quickpizza')}/api/pizza`, JSON.stringify({ mustBeVegetarian: true }), {
    headers: { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' },
  });
  const parsed = Recommendation.safeParse(res.json());

  check(parsed, { 'answer matches the contract': (p) => p.success });
  if (!parsed.success) console.error(JSON.stringify(parsed.error.issues));
}
