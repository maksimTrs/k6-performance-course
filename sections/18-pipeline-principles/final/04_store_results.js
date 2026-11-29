// Storing results and trends
//
// One run tells you "pass or fail today". A stored run tells you "is it getting
// slower". This script writes one small JSON record per run, named by the test id.
//
//   mkdir -p results/history
//   TESTID=build-101 GIT_COMMIT=a1b2c3d k6 run 04_store_results.js
//   TESTID=build-102 GIT_COMMIT=d4e5f6a k6 run 04_store_results.js
//   python3 04_trend.py results/history            # table + history.csv
//
// Target: QuickPizza on http://localhost:3333 (local only).

// --- keep
// Imports, target and the user journey. Nothing new here.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const TOKEN = __ENV.QP_TOKEN || 'abcdef0123456789';

export const options = {
  vus: 2,
  duration: __ENV.DURATION || '10s',
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<500'] },
  // p(99) is not in the summary unless you ask for it.
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};

export default function () {
  const res = http.post(`${BASE_URL}/api/pizza`, JSON.stringify({ maxNumberOfToppings: 4 }), {
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${TOKEN}` },
    tags: { name: 'pizza' },
  });
  check(res, { 'pizza is 200': (r) => r.status === 200 });
  // Demo knob: INJECT_DELAY=0.3 adds a slow call, to draw a regression into the trend.
  if (__ENV.INJECT_DELAY) http.get(`${BASE_URL}/api/delay/${__ENV.INJECT_DELAY}`, { tags: { name: 'injected_delay' } });
  sleep(0.5);
}

// ---
// A result without identity is useless next week.
// Three facts turn numbers into a record: which run, which code, when.
// TESTID comes from the pipeline (build number). Without it we make one from
// the clock, so a run on a laptop still gets a unique file.
const TESTID = __ENV.TESTID || `local-${Date.now()}`;
const COMMIT = __ENV.GIT_COMMIT || 'unknown';
const HISTORY_DIR = __ENV.HISTORY_DIR || 'results/history';

// ---
// Decide what to keep. Not everything: the full summary is large and most of it
// never gets read. Keep the numbers you will plot or compare, in flat fields
// with the unit in the name, so nobody has to guess later.
function record(data) {
  const duration = data.metrics.http_req_duration.values;
  return {
    testid: TESTID,
    commit: COMMIT,
    finished_at: new Date().toISOString(),
    test_seconds: Math.round(data.state.testRunDurationMs / 1000),
    requests: data.metrics.http_reqs.values.count,
    requests_per_second: Number(data.metrics.http_reqs.values.rate.toFixed(2)),
    p95_ms: Number(duration['p(95)'].toFixed(2)),
    p99_ms: Number(duration['p(99)'].toFixed(2)),
    avg_ms: Number(duration.avg.toFixed(2)),
    error_rate: data.metrics.http_req_failed.values.rate,
  };
}

// ---
// Did the run pass? The summary data knows: every threshold carries an `ok` flag.
// Store the verdict next to the numbers. A trend line where you cannot tell the
// red builds from the green ones leads to wrong conclusions.
function passed(data) {
  return Object.values(data.metrics).every(
    (metric) => !metric.thresholds || Object.values(metric.thresholds).every((t) => t.ok)
  );
}

// ---
// handleSummary() returns "file name -> content". k6 writes the files for us.
// Three traps:
//   1. Once you define handleSummary, the terminal summary is gone unless you
//      return `stdout` yourself.
//   2. k6 does not create folders. The pipeline must `mkdir -p` first, or the
//      record is lost with only an error line in the log.
//   3. `--summary-mode disabled` switches handleSummary off too. No summary, no record.
// One file per run, never one shared file: k6 can only overwrite, not append.
export function handleSummary(data) {
  const row = { ...record(data), passed: passed(data) };
  return {
    stdout: textSummary(data, { indent: ' ', enableColors: false }),
    [`${HISTORY_DIR}/${TESTID}.json`]: JSON.stringify(row, null, 2),
  };
}
