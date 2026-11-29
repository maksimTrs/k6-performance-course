// Trace headers. Each journey gets a new trace id, sent on every request as a
// W3C traceparent header. The server's tracing agent continues OUR trace, so
// one checkout in k6 is one trace in Tempo, with every server span inside it.
import { randomBytes } from 'k6/crypto';

// --- keep
// A random hex string of the given number of bytes.
function hex(bytes: number): string {
  return Array.from(new Uint8Array(randomBytes(bytes)), (x) => x.toString(16).padStart(2, '0')).join('');
}

let traceId = '';

// ---
// A new trace id at the start of every journey. The current one is readable,
// so a slow journey can leave a bookmark to it.
export function beginTrace(): string {
  traceId = hex(16);
  return traceId;
}
export function currentTraceId(): string { return traceId; }

// ---
// traceparent = version - trace id - this request's span id - flags.
// Flags 01 means "sampled": please record this trace. With 00 the server would
// follow our trace id but keep nothing.
export function traceHeaders(): Record<string, string> {
  if (!traceId) beginTrace();
  return { traceparent: `00-${traceId}-${hex(8)}-01`, 'X-Correlation-ID': traceId };
}
