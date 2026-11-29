// Shared end-of-test report for every pipeline in this course.
//
// One handleSummary() writes four things from the same data, so the terminal,
// the CI server and the pull request can never disagree:
//
//   stdout                the normal text summary (people read this in the log)
//   <dir>/summary.json    raw numbers, the input for baselines and trends
//   <dir>/summary.md      a small Markdown table for a PR comment / job summary
//   <dir>/junit.xml       one test case per threshold, for Jenkins/GitLab trend graphs
//   <dir>/plot.csv        one header line + one value line, for the Jenkins Plot plugin
//
// Use it like this in a test script:
//   import { buildReport } from './lib/report.js';
//   export function handleSummary(data) { return buildReport(data, { name: 'smoke' }); }
//
// The data shape is the default handleSummary() shape of k6 2.x
// (metrics / root_group / options / state). The flag --new-machine-readable-summary
// changes that shape, so do not combine it with this file.

import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

const OUT_DIR = __ENV.RESULTS_DIR || 'results';

// XML has five characters that must never appear raw inside an attribute.
function xmlEscape(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function round(n, digits = 2) {
  if (n === undefined || n === null || Number.isNaN(n)) return 'n/a';
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
}

// Every threshold of the run as a flat list: { metric, expression, ok }.
export function listThresholds(data) {
  const rows = [];
  for (const [metric, m] of Object.entries(data.metrics)) {
    if (!m.thresholds) continue;
    for (const [expression, result] of Object.entries(m.thresholds)) {
      rows.push({ metric, expression, ok: result.ok });
    }
  }
  return rows;
}

// The handful of numbers a reviewer wants first.
export function headline(data) {
  const m = data.metrics;
  const dur = m.http_req_duration ? m.http_req_duration.values : {};
  const failed = m.http_req_failed ? m.http_req_failed.values.rate : undefined;
  const reqs = m.http_reqs ? m.http_reqs.values : {};
  const checks = m.checks ? m.checks.values : {};
  return {
    requests: reqs.count,
    rps: round(reqs.rate),
    p95_ms: round(dur['p(95)']),
    p90_ms: round(dur['p(90)']),
    avg_ms: round(dur.avg),
    max_ms: round(dur.max),
    error_rate: failed === undefined ? 'n/a' : round(failed, 4),
    checks_pass_rate: checks.rate === undefined ? 'n/a' : round(checks.rate, 4),
  };
}

export function toMarkdown(data, meta) {
  const h = headline(data);
  const thresholds = listThresholds(data);
  const failedCount = thresholds.filter((t) => !t.ok).length;
  const verdict = failedCount === 0 ? 'PASSED' : `FAILED (${failedCount} threshold${failedCount > 1 ? 's' : ''})`;
  const lines = [];
  // The marker lets a pipeline find and update its own comment instead of adding a new one.
  lines.push(`<!-- k6-report:${meta.name} -->`);
  lines.push(`### k6 ${meta.name}: ${verdict}`);
  lines.push('');
  lines.push('| requests | req/s | p95 (ms) | avg (ms) | max (ms) | error rate | checks |');
  lines.push('|---:|---:|---:|---:|---:|---:|---:|');
  lines.push(`| ${h.requests} | ${h.rps} | ${h.p95_ms} | ${h.avg_ms} | ${h.max_ms} | ${h.error_rate} | ${h.checks_pass_rate} |`);
  lines.push('');
  lines.push('| threshold | result |');
  lines.push('|---|---|');
  for (const t of thresholds) {
    lines.push(`| \`${t.metric}\` ${t.expression.replace(/\|/g, '\\|')} | ${t.ok ? 'ok' : '**FAILED**'} |`);
  }
  if (meta.commit) lines.push('', `commit \`${meta.commit}\``);
  return lines.join('\n') + '\n';
}

export function toJUnit(data, meta) {
  const thresholds = listThresholds(data);
  const failures = thresholds.filter((t) => !t.ok).length;
  const seconds = round((data.state.testRunDurationMs || 0) / 1000, 3);
  const cases = thresholds.map((t) => {
    const name = xmlEscape(`${t.metric} ${t.expression}`);
    const open = `    <testcase classname="k6.${xmlEscape(meta.name)}" name="${name}" time="0"`;
    if (t.ok) return `${open}/>`;
    return `${open}>\n      <failure message="threshold crossed: ${name}"/>\n    </testcase>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuites tests="${thresholds.length}" failures="${failures}">`,
    `  <testsuite name="k6.${xmlEscape(meta.name)}" tests="${thresholds.length}" failures="${failures}" time="${seconds}">`,
    ...cases,
    '  </testsuite>',
    '</testsuites>',
    '',
  ].join('\n');
}

// The Jenkins Plot plugin reads a CSV with a header row and ONE row of numbers,
// and draws one line per column across builds.
export function toPlotCsv(data) {
  const h = headline(data);
  return `p95_ms,avg_ms\n${h.p95_ms},${h.avg_ms}\n`;
}

export function buildReport(data, meta = {}) {
  const info = {
    name: meta.name || __ENV.TEST_NAME || 'k6',
    commit: meta.commit || __ENV.GIT_COMMIT || __ENV.GITHUB_SHA || '',
  };
  const stored = {
    name: info.name,
    commit: info.commit,
    testid: __ENV.TESTID || '',
    headline: headline(data),
    thresholds: listThresholds(data),
    metrics: data.metrics,
  };
  return {
    stdout: textSummary(data, { indent: ' ', enableColors: false }),
    [`${OUT_DIR}/summary.json`]: JSON.stringify(stored, null, 2),
    [`${OUT_DIR}/summary.md`]: toMarkdown(data, info),
    [`${OUT_DIR}/junit.xml`]: toJUnit(data, info),
    [`${OUT_DIR}/plot.csv`]: toPlotCsv(data),
  };
}
