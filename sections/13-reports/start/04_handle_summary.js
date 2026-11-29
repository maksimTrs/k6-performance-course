// handleSummary: custom text, JSON, JUnit
// Run:  k6 run -e ERROR_EVERY=20 04_handle_summary.js
// Writes: ../samples/summary.txt, ../samples/summary.json, ../samples/junit.xml

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { buildOptions, journey } from './lib/workload.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

export const options = buildOptions();

export default function () {
  journey();
}

const OUT = __ENV.OUT_DIR || '../samples';

// ---
// A small helper: one line of text we would paste into a chat or a pull request.
// data.metrics is keyed by metric name. Trend values are in data.metrics[name].values,
// with keys like 'avg' and 'p(95)'. Rates have 'rate', 'passes' and 'fails'.


// ---
// JUnit is the XML that Jenkins, GitLab and GitHub test reporters understand.
// We turn every THRESHOLD into one test case: passed, or failed with the real value.
// A threshold lives at data.metrics[name].thresholds[expression].ok

      // ---
      // A passed threshold is an empty <testcase>. A failed one carries a <failure>
      // with the measured values, so the pipeline page shows WHY without opening a log.
      // Escape quotes and "<": a threshold like p(95)<400 is not valid XML as it stands.


// ---
// handleSummary runs once, after the test, with all the end-of-test data.
// It returns an object: each KEY is where to write, each VALUE is what to write.
// 'stdout' is the terminal. Any other key is a file path.
// Trap: the moment you export handleSummary, k6 stops printing its own summary.
// If you still want it, you must return it yourself: that is what textSummary is for.
