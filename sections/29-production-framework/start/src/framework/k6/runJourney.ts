// Wraps ONE customer journey (a browse, a checkout) and measures it the way the
// customer feels it: from the first click to the last answer, login included.
import { check } from 'k6';
import { metrics } from './metrics.ts';
import { beginTrace } from './trace.ts';
import { AuthError, ContractError, DataExhaustedError } from '../errors.ts';

// --- keep
// Slow-journey bookmarks: at most this many log lines per VU, so logs stay small.
const MAX_BOOKMARKS = 3;
let bookmarks = 0;

export function runJourney(name: string, slowMs: number, work: () => void): void {
  // ---
  // Count the start, and add a zero to every failure counter, so each counter
  // exists in the results even when nothing went wrong. A gate on a counter
  // that never appeared would have no evidence.

  // ---
  // Run the journey. Any exception means the journey failed. Our own error
  // types tell us why; anything else is a bug in the test, counted on its own.

    // ---
    // Whatever happened: exactly one duration, one outcome and one "completed"
    // per start. Failed journeys keep their time too: a slow failure is still slow.

    // ---
    // A journey slower than the promise leaves a bookmark: its trace id,
    // to open in Tempo. Never as a metric tag: a tag with a new value on every
    // journey would create a new time series each time.
