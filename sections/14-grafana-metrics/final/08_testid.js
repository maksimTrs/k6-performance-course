// Tagging every run with a test id
// Run:  ./08_run_with_testid.sh            (it builds the id and runs this file)
// By hand:
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=checkout-20261118-1905-ab12cd3 --tag env=local --tag build=ab12cd3 08_testid.js
//
// Without a test id, yesterday's run and today's run are the same series
// in Prometheus and you cannot tell them apart. With one, every sample
// of a run carries the same label and "show me run X" is one filter.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export const options = {
  vus: 4,
  duration: '20s',
  // ---
  // Tags set here apply to EVERY sample of the run. Use them for facts
  // that describe the run and have few different values: which
  // environment, which build.
  // The trap: one --tag on the command line REPLACES this whole object.
  // Run with "--tag testid=x" and env and build below are gone. So pass
  // all run tags the same way. We pass all three on the command line and
  // keep this block only as the default for a run with no --tag at all.
  // (k6 has an experimental feature, --features merge-run-tags, that
  // merges instead. It is listed by "k6 features"; do not depend on it yet.)
  tags: {
    env: __ENV.TARGET_ENV || 'local',
    build: __ENV.BUILD || 'dev',
  },
};

// ---
// The script can read the run's tags. exec.test.options holds the final
// options after the command line was applied, so this prints the real
// test id. Print it once, in setup(), so it is in the console output and
// in the CI log next to the results.
export function setup() {
  const testid = exec.test.options.tags.testid || '(none: run with --tag testid=...)';
  console.log(`testid=${testid} env=${exec.test.options.tags.env} build=${exec.test.options.tags.build}`);
  return { testid };
}

// ---
// A good habit that costs one header: tell the SERVER which test a
// request belongs to. Its access log and its traces then carry the same
// id as the k6 metrics. The server-side section builds on this.
export default function (data) {
  const res = http.get(`${BASE_URL}/api/quotes`, {
    headers: { 'X-Test-Id': data.testid },
    tags: { name: 'GET /api/quotes' },
  });
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(0.5);
}
