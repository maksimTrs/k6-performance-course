// Server-side lessons helper  The two headers that carry context from k6 to the server.
// The trace-context lesson types traceparent() by hand in its own file to explain it.
// Every later lesson imports the same code from here.
import { randomBytes } from 'k6/crypto';
import exec from 'k6/execution';

// Bytes -> lowercase hex text. A trace id is 16 random bytes = 32 hex characters.
function hex(buffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

// A new W3C trace context for ONE request.
//   00         version
//   <32 hex>   trace id: names the whole request, across every service
//   <16 hex>   parent id: the span that made this call (here: k6 itself)
//   01         flags: "sampled", please record this trace
export function newTrace() {
  const traceId = hex(randomBytes(16));
  const spanId = hex(randomBytes(8));
  return { traceId, header: `00-${traceId}-${spanId}-01` };
}

// The test id of this run: --tag testid=..., else -e TESTID=..., else "no-testid".
export function testId() {
  return (exec.test.options.tags && exec.test.options.tags.testid) || __ENV.TESTID || 'no-testid';
}

// W3C baggage: facts that travel with the request. SlowShop's OpenTelemetry
// agent copies each entry onto its spans and log lines (the Java agent lesson).
// Values must not contain spaces, commas or semicolons.
export function baggage(extra = {}) {
  const entries = Object.assign({ testid: testId(), scenario: exec.scenario.name }, extra);
  return Object.keys(entries)
    .map((k) => `${k}=${encodeURIComponent(entries[k])}`)
    .join(',');
}

// Headers for one request: a fresh trace plus the baggage.
// Returns the trace id too, so the script can log it for a slow request.
export function contextHeaders(extraBaggage) {
  const trace = newTrace();
  return {
    traceId: trace.traceId,
    headers: { traceparent: trace.header, baggage: baggage(extraBaggage), 'X-Test-Id': testId() },
  };
}
