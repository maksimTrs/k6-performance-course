// A threshold that judges nothing: the silent alarm
// Run:  k6 run -e DURATION=6s 10_silent_alarm.js

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { buildOptions, journey } from './lib/workload.js';

// ---
// Two rules on the checkout request. The first has a spelling mistake in the tag value:
// no request is ever called "chekout", so the rule has no samples to judge.
// The second is spelled right. Read both rules in the THRESHOLDS block of the summary.
export const options = buildOptions({
  thresholds: {
    'http_req_duration{name:chekout}': ['p(95)<250'],
    'http_req_duration{name:checkout}': ['p(95)<250'],
  },
});

// ---
// The shared journey: browse, order a pizza, check out.
export default function () {
  journey();
}
