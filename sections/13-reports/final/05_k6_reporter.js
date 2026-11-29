// HTML report with k6-reporter
// Run:  k6 run -e ERROR_EVERY=20 05_k6_reporter.js
// Writes: ../samples/k6-reporter.html
// k6-reporter is a community project by Ben Coleman (github.com/benc-uk/k6-reporter).
// It turns the handleSummary data into one static HTML page.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { buildOptions, journey } from './lib/workload.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

// --- keep
// Import the reporter straight from GitHub. Pin a version tag, never "main":
// "main" can change under you between two pipeline runs.
// In a locked-down network, download bundle.js once and import it from disk.
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/3.0.4/dist/bundle.js';

export const options = buildOptions();

export default function () {
  journey();
}

// ---
// htmlReport(data, options) returns the HTML as a string. We write it to a file
// and keep the normal text summary on the terminal.
// The reporter reads the classic handleSummary data. Do NOT run this script with
// --new-machine-readable-summary: the data has another shape and the report breaks.
export function handleSummary(data) {
  const out = __ENV.OUT_DIR || '../samples';
  return {
    [`${out}/k6-reporter.html`]: htmlReport(data, { title: 'QuickPizza shopper journey' }),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}
