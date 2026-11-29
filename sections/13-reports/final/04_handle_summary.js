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
function oneLine(data) {
  const dur = data.metrics.http_req_duration.values;
  const failed = data.metrics.http_req_failed.values;
  const reqs = data.metrics.http_reqs.values;
  return (
    `requests=${reqs.count} (${reqs.rate.toFixed(1)}/s) ` +
    `p95=${dur['p(95)'].toFixed(0)}ms max=${dur.max.toFixed(0)}ms ` +
    `errors=${(failed.rate * 100).toFixed(2)}%`
  );
}

// ---
// JUnit is the XML that Jenkins, GitLab and GitHub test reporters understand.
// We turn every THRESHOLD into one test case: passed, or failed with the real value.
// A threshold lives at data.metrics[name].thresholds[expression].ok
function junit(data) {
  const cases = [];
  let failures = 0;
  for (const [metric, m] of Object.entries(data.metrics)) {
    for (const [expression, result] of Object.entries(m.thresholds || {})) {
      const name = `${metric}: ${expression}`.replace(/"/g, '&quot;').replace(/</g, '&lt;');
      // ---
      // A passed threshold is an empty <testcase>. A failed one carries a <failure>
      // with the measured values, so the pipeline page shows WHY without opening a log.
      // Escape quotes and "<": a threshold like p(95)<400 is not valid XML as it stands.
      if (result.ok) {
        cases.push(`    <testcase classname="k6.thresholds" name="${name}"/>`);
      } else {
        failures++;
        const values = JSON.stringify(m.values).replace(/"/g, '&quot;').replace(/</g, '&lt;');
        cases.push(
          `    <testcase classname="k6.thresholds" name="${name}">\n` +
            `      <failure message="threshold crossed">${values}</failure>\n    </testcase>`,
        );
      }
    }
  }
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n<testsuites>\n` +
    `  <testsuite name="k6 thresholds" tests="${cases.length}" failures="${failures}">\n` +
    `${cases.join('\n')}\n  </testsuite>\n</testsuites>\n`
  );
}

// ---
// handleSummary runs once, after the test, with all the end-of-test data.
// It returns an object: each KEY is where to write, each VALUE is what to write.
// 'stdout' is the terminal. Any other key is a file path.
// Trap: the moment you export handleSummary, k6 stops printing its own summary.
// If you still want it, you must return it yourself: that is what textSummary is for.
export function handleSummary(data) {
  return {
    stdout: textSummary(data, { indent: ' ', enableColors: true }) + `\n\nSUMMARY ${oneLine(data)}\n`,
    [`${OUT}/summary.txt`]: `${oneLine(data)}\n\n` + textSummary(data, { indent: ' ', enableColors: false }),
    [`${OUT}/summary.json`]: JSON.stringify(data, null, 2),
    [`${OUT}/junit.xml`]: junit(data),
  };
}
