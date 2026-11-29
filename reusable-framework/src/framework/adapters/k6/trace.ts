import { randomBytes } from 'k6/crypto';
function hex(bytes: number): string {
  return Array.from(new Uint8Array(randomBytes(bytes)), x => x.toString(16).padStart(2,'0')).join('');
}
let traceId = '';
export function beginTrace(): void { traceId = hex(16); }
export function traceHeaders(): Record<string,string> {
  if (!traceId) beginTrace();
  // Context propagation only. This does not create/export client spans.
  return {'traceparent':`00-${traceId}-${hex(8)}-00`, 'X-Correlation-ID':traceId};
}
