// Tuning: timeouts, connection reuse, discardResponseBodies
// Run 1: k6 run 10_tuning_timeouts_reuse_discard.js
// Run 2: k6 run -e REUSE=off 10_tuning_timeouts_reuse_discard.js      (new connection per request)
// Run 3: k6 run -e DISCARD=on 10_tuning_timeouts_reuse_discard.js     (throw response bodies away)
// QuickPizza: GET /api/delay/{seconds}, GET /api/bytes/{n}. The helper's GET /conn tells
// which TCP connection served the request (start it with ./helpers/start.sh).

// --- keep
// Imports and URLs.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const HELPER_URL = __ENV.HELPER_URL || 'http://localhost:18100';

// ---
// Two options, switched from the command line so we can compare runs.
// noConnectionReuse: open a new TCP connection for every request (default: reuse them).
// discardResponseBodies: read the body off the network and throw it away, never keep it.
export const options = {
  noConnectionReuse: __ENV.REUSE === 'off',
  discardResponseBodies: __ENV.DISCARD === 'on',
};

export default function () {
  // ---
  // Timeouts. k6 waits 60 seconds for a response by default. A real client gives up
  // much sooner. Set the timeout you actually promise your users.
  // The endpoint takes 3 seconds and we allow 1: the request fails on the CLIENT side.
  const slow = http.get(`${BASE_URL}/api/delay/3`, {
    timeout: '1s',
    tags: { name: 'delay-timeout' },
  });
  console.log(`timeout: status=${slow.status} error="${slow.error}" error_code=${slow.error_code}`);

  // ---
  // A timed-out request has status 0. There was no response, so no status code.
  // Trap: a check like "status is not 500" passes on status 0. Check for what you WANT.
  // error_code is k6's own number for what went wrong: 1050 means request timeout.
  check(slow, { 'timed out: status 0, code 1050': (r) => r.status === 0 && r.error_code === 1050 });

  // ---
  // Connection reuse. Opening a connection costs a TCP handshake, plus a TLS handshake
  // on https. With keep-alive one connection serves many requests.
  // The helper reports which connection each request arrived on.
  const ids = [];
  for (let i = 0; i < 5; i++) {
    const r = http.get(`${HELPER_URL}/conn`, { responseType: 'text' });
    ids.push(r.json('connectionId'));
  }
  const distinct = new Set(ids).size;
  console.log(`5 requests used ${distinct} connection(s): ${ids}`);

  // ---
  // Reuse on: 1 connection. Reuse off: 5 connections, one new handshake per request.
  // Turn reuse off only when your real clients do not keep connections alive.
  // It makes every request slower and can exhaust ports on the load generator.
  check(ids, {
    'connection count matches the option': () => distinct === (options.noConnectionReuse ? 5 : 1),
  });

  // ---
  // Response bodies. By default k6 keeps every body it receives in memory.
  // With discardResponseBodies the body is null: less memory and less CPU on the generator.
  const big = http.get(`${BASE_URL}/api/bytes/200000`, { tags: { name: 'bytes' } });
  console.log(`200 kB download: status=${big.status} body kept=${big.body !== null}`);

  // ---
  // The trap: with bodies discarded you cannot parse or correlate anything.
  // Ask for the body back on the few requests that need it with responseType: 'text'.
  // Good default for big tests: discard everything, keep only what the script reads.
  const needed = http.get(`${BASE_URL}/api/json?orderId=42`, { responseType: 'text' });
  check(needed, { 'kept the one body we need': (r) => r.json('orderId') === '42' });
}
