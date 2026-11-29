// Reading results like an engineer: what to look at first
// Run:  k6 run -e ERROR_EVERY=20 01_reading_results.js
// The run has a planted problem: every 20th shopper gets a 503 at checkout.
// We read the summary in a fixed order and find it.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { buildOptions, journey } from './lib/workload.js';

// ---
// Reading order, step 1: DID THE TEST DO WHAT I ASKED?
// Look at EXECUTION before any response time: vus max, iterations, http_reqs per second.
// If you asked for 5 users and the summary says vus max=1, nothing below it means anything.
// summaryTrendStats adds p(99) and the count, because "p(95) of 12 samples" is not a p95.
export const options = buildOptions({
  summaryTrendStats: ['count', 'avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
});

// ---
// Step 2: ERRORS BEFORE SPEED. http_req_failed and checks come before http_req_duration.
// Failed requests are often fast (a 503 returns in a millisecond), so they make
// the response times look BETTER. This run shows it: read the checkout line.
//
// Step 3: THRESHOLDS. The block at the top is the verdict. Read which ones crossed.
//
// Step 4: only now the response times, and the tail first:
// p(95) and p(99) before avg. Compare med with p(95): a big gap means two kinds of request.
//
// Step 5: the tagged lines ({ name:... }). The global number is a mix of three endpoints.
// The slow one hides behind the two fast ones until you split it out.
export default function () {
  journey();
}

// ---
// Step 6: write down what you saw, as numbers, before you open a dashboard.
// A one-line note per run is the cheapest performance history you will ever have.
// teardown() runs once at the end and is a handy place for a reminder.
export function teardown() {
  console.log('Read in this order: execution -> errors -> thresholds -> tail latency -> per-endpoint.');
}
