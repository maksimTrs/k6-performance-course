// From breakpoint to capacity number
// Target: the capacity lab (one SlowShop instance limited to ONE CPU):
//   docker compose -p capacity -f ../scale/compose.yaml up -d
// Run:  k6 run 01_breakpoint_to_capacity.js
//       k6 run -e BASE_URL=http://localhost:18092 01_breakpoint_to_capacity.js   (two instances)
// Read: the THRESHOLDS block. The capacity number is the LAST step where both lines pass.
// A breakpoint test tells you where the system breaks. A capacity number is smaller:
// it is the highest load at which the system still keeps its promise (the SLO).

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
const BASE = __ENV.BASE_URL || 'http://localhost:18091';
const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// ---
// The staircase. Each step holds one request rate long enough to get a
// stable p95. A smooth ramp finds the breaking point too, but it cannot tell
// you "at 1500 requests per second the p95 was X", because the rate never stands still.


// ---
// The SLO we measure against. Write it down BEFORE the test.
// Capacity without an SLO is meaningless: every system can do more
// requests per second if nobody cares how slow or how broken they are.


// ---
// Build one scenario per step, each tagged with its rate, and one pair of
// thresholds per step. k6 then reports pass or fail for every step
// separately. The tag is the trick: thresholds can filter on any tag.

// ---
// Dropped iterations get a step filter too. If k6 could not start the
// requests, the delivered rate was lower than the step says, and a "pass"
// at that step would be a lie. We allow 1 percent of the step.


// ---
// A small realistic mix: most users look at lists, some open a product.
// The capacity number belongs to THIS mix. Change the mix and you must
// measure again.
