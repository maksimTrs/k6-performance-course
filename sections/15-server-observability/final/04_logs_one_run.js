// Logs in Loki, filtered to one test run
// Run:
//   source ../../../stack/observability/k6-otel.env
//   TESTID=logs-demo-1
//   k6 run -o opentelemetry --tag testid=$TESTID \
//     --log-output=loki=http://localhost:3100/loki/api/v1/push,label.app=k6,label.testid=$TESTID \
//     04_logs_one_run.js
// Then: Grafana > Explore > Loki, the queries in 04_logs_queries.md.
//
// A server writes logs for every user at once. During a load test you
// want only the lines YOUR requests caused. Two sources, one id:
//   1. the server's logs, labelled by the baggage our requests carry
//   2. k6's own logs, sent to Loki by --log-output

// --- keep
// Setup that is not typed on camera.
import { sleep } from 'k6';
import { buy, report, setFault } from './lib/shop.js';
import { contextHeaders, testId } from './lib/context.js';

export const options = {
  scenarios: {
    buy: { executor: 'constant-vus', exec: 'buyJourney', vus: 20, duration: '30s' },
    report: { executor: 'constant-vus', exec: 'reportJourney', vus: 40, duration: '30s' },
  },
};

// ---
// A healthy SlowShop logs almost nothing per request, which is normal:
// logs are for things that go wrong. So we make something go wrong.
// The small_pool fault shrinks the database connection pool to 3. The
// report scenario runs a heavy query that holds a connection for a long
// time; buyers then queue for one, give up after 3 s, and the server
// logs an error for each. The baggage header on the switch request puts
// our test id on the server's "FAULT small_pool -> ON" line too.
// console.log lines from k6 go to Loki because of --log-output.
export function setup() {
  setFault('small_pool', true, { baggage: `testid=${testId()},scenario=setup` });
  console.log(`run ${testId()}: fault small_pool ON for this test`);
}

// ---
// The request headers do the work. contextHeaders() adds
//   baggage: testid=<run>,scenario=<scenario>
// and the OpenTelemetry agent on the server copies both onto every log
// line that request causes. We also keep the trace id of each request.
export function buyJourney() {
  const traces = {};
  const res = buy((name) => {
    const ctx = contextHeaders();
    traces[name] = ctx.traceId;
    return ctx.headers;
  });

  // ---
  // When a step fails on the server (5xx), write ONE k6 log line with the
  // facts you will search for: which step, the status, the trace id, the
  // test id. Keep the wording fixed ("request failed") so a query can
  // match it. This line and the server's error line for the same request
  // share the trace id: that is the bridge between the two logs.
  const steps = { login: 'POST /api/auth/login', cart: 'POST /api/cart/items', order: 'POST /api/orders' };
  for (const step of Object.keys(steps)) {
    const r = res[step];
    if (r && r.status >= 500) {
      console.error(`request failed step=${step} status=${r.status} trace_id=${traces[steps[step]]} testid=${testId()}`);
      break;
    }
  }
  sleep(0.2);
}

export function reportJourney() {
  report(() => contextHeaders().headers);
}

// ---
// Always put the fault back, even if the test was stopped half way:
// teardown() still runs after Ctrl+C. A fault left ON ruins the next
// person's test and they will not know why.
export function teardown() {
  setFault('small_pool', false, { baggage: `testid=${testId()},scenario=teardown` });
  console.log(`run ${testId()}: fault small_pool OFF`);
}
