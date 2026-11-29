// Companion of the lint lesson: a script with the mistakes the linter is there to catch.
// It RUNS (k6 does not care). The linter reports it:
//   npx eslint -c 07_eslint.config.mjs 07_bad_example.ts
// Do not fix this file; it is the "before" picture.

// --- keep
// Already in the start file. Not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import { WebSocket } from 'k6/experimental/websockets';

export const options = { vus: 1, iterations: 1 };

export default function () {
  const res = http.get('http://localhost:3333/ready');
  const unused = WebSocket.name;
  console.log('status is ' + res.status);
  check(res, { ok: (r) => r.status == 200 });
}
