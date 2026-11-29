// Demo: averages lie: percentiles, p95, p99, tail latency
// Run:  k6 run 03_averages_lie.js
// 9 of every 10 requests are fast. 1 is slow. Look at what the average
// says, then at what the percentiles say.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// A small fixed amount of work: 5 users share 200 requests.
// summaryTrendStats chooses which statistics the summary prints for
// response times. The default list has no p(99), so ask for it.
export const options = {
  vus: 5,
  iterations: 200,
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
};

// ---
// QuickPizza has a helper endpoint, /api/delay/<seconds>, that waits and
// then answers. Use it to build a known mix: every 10th request takes
// 2 seconds, all the others take 20 milliseconds.
// exec.scenario.iterationInTest numbers the iterations 0, 1, 2 ... across
// all VUs, so exactly 20 of the 200 requests are slow.
export default function () {
  const slow = exec.scenario.iterationInTest % 10 === 9;
  http.get(`${BASE_URL}/api/delay/${slow ? '2' : '0.02'}`, {
    tags: { name: 'delay', speed: slow ? 'slow' : 'fast' },
  });
}

// ---
// Print the numbers side by side, with what each one claims.
export function handleSummary(data) {
  const d = data.metrics.http_req_duration.values;
  const ms = (v) => `${v.toFixed(0)} ms`.padStart(8);
  const lines = [
    '',
    `requests: ${data.metrics.http_reqs.values.count}   (90 % take about 20 ms, 10 % take about 2000 ms)`,
    '',
    `average ${ms(d.avg)}   <- describes nobody: no request took this long`,
    `median  ${ms(d.med)}   <- the typical request`,
    `p95     ${ms(d['p(95)'])}   <- 95 % of requests were at least this fast`,
    `p99     ${ms(d['p(99)'])}`,
    `max     ${ms(d.max)}   <- the single worst request`,
    '',
    'The average looks acceptable. One request in ten took 2 seconds, and only',
    'the percentiles show it.',
    '',
  ];
  return { stdout: lines.join('\n') };
}

// ---
// What to take away:
//   - An average needs every value to be similar. Response times are not:
//     most are fast and a few are very slow (a long tail).
//   - A percentile is a promise about a share of users. "p95 = 300 ms"
//     means 95 % of requests took 300 ms or less.
//   - One page load makes many requests. If 1 % of requests are slow and
//     a page needs 20 of them, about 18 % of page views contain a slow
//     one (1 - 0.99^20). The tail is what users feel.
//   - Thresholds in this course are written on p95 or p99, never on avg.
