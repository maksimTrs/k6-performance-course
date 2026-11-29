import { check } from 'k6';
import { metrics } from './metrics.ts';
import { beginTrace } from './trace.ts';
import { AuthError, ContractError, DataExhaustedError } from '../../core/errors.ts';
// Exactly one started/completed/outcome sample per synchronous journey invocation.
export function runJourney(work: () => void): void {
  metrics.started.add(1); metrics.harnessErrors.add(0); metrics.dataExhausted.add(0);
  metrics.authFailures.add(0);
  beginTrace();
  const start = Date.now();
  let ok = false;
  try { work(); ok = true; }
  catch (error) {
    if (error instanceof DataExhaustedError) metrics.dataExhausted.add(1);
    else if (!(error instanceof AuthError) && !(error instanceof ContractError)) metrics.harnessErrors.add(1);
    // No response bodies, credentials, per-user IDs or unbounded per-failure logs.
  } finally {
    metrics.duration.add(Date.now()-start);
    metrics.failed.add(!ok); metrics.completed.add(1);
    check(ok,{'journey business contract': value => value});
  }
}
