// Built-in HTTP metrics and the request timeline
// Every HTTP request is split into phases. k6 measures each phase.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 01_builtin_http_metrics.js
//   k6 run --summary-mode full 01_builtin_http_metrics.js     shows every http_req_* metric

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// k6 also keeps every phase as a metric for the whole test:
// http_req_blocked, http_req_connecting, http_req_tls_handshaking,
// http_req_sending, http_req_waiting, http_req_receiving, http_req_duration.
// Plus http_reqs (how many) and http_req_failed (what share failed).
// The default summary prints only the main ones. --summary-mode full
// prints every phase. summaryTrendStats picks the numbers per timing.
export const options = {
  vus: 1,
  iterations: 1,
  summaryTrendStats: ['min', 'avg', 'max'],
};

// ---
// res.timings holds the phases of ONE request, in milliseconds.
// This helper prints them in the order they happen on the wire:
// blocked -> connecting -> tls -> sending -> waiting -> receiving.
function timeline(label, res) {
  const t = res.timings;
  const ms = (n) => n.toFixed(2).padStart(8);
  console.log(
    `${label.padEnd(22)} blocked=${ms(t.blocked)} connecting=${ms(t.connecting)} tls=${ms(t.tls_handshaking)}` +
      ` sending=${ms(t.sending)} waiting=${ms(t.waiting)} receiving=${ms(t.receiving)} | duration=${ms(t.duration)}`
  );
}

export default function () {
  // ---
  // Request 1: the first request to a host has to open a TCP connection.
  // That time is in `connecting`, and `blocked` includes it.
  // tls is 0 here because our target is plain http.
  timeline('1 first request', http.get(`${BASE}/api/quotes`));

  // ---
  // Request 2: same host again. k6 reuses the open connection, like a browser.
  // Now connecting is 0. This is why the first request of a VU is often slower.
  timeline('2 reused connection', http.get(`${BASE}/api/quotes`));

  // ---
  // Request 3: the server waits 300 ms before it answers.
  // All of that shows up in `waiting`, also called time to first byte (TTFB).
  // A high waiting time means: the server is slow, not the network.
  timeline('3 slow server', http.get(`${BASE}/api/delay/0.3`));

  // ---
  // Request 4: a big answer, 2 MB of random bytes.
  // Now `receiving` grows: the time to download the body.
  // A high receiving time means: large payload or slow network.
  const big = http.get(`${BASE}/api/bytes/2000000`);
  timeline('4 large response', big);

  // ---
  // The rule to remember: duration = sending + waiting + receiving.
  // blocked and connecting are NOT inside http_req_duration.
  // The common mistake is to think http_req_duration is the full time a
  // user waits. Connection setup comes on top, and so does page rendering.
  const t = big.timings;
  const sum = t.sending + t.waiting + t.receiving;
  console.log(`sending + waiting + receiving = ${sum.toFixed(2)} ms, duration = ${t.duration.toFixed(2)} ms`);
}
