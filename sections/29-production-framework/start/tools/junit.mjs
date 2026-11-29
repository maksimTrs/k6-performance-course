// Writes the verdict as JUnit XML, the format every CI server can show as a
// test report: one test case per gate, plus one per evidence issue.
export function junitXml(runId, summary, issues) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cases = [];
  for (const [metric, value] of Object.entries(summary?.metrics ?? {}))
    for (const [rule, gate] of Object.entries(value.thresholds ?? {}))
      cases.push({ name: `${metric}: ${rule}`, failed: !gate.ok });
  for (const issue of issues.filter((i) => !i.includes(': p(') && !i.includes(': rate') && !i.includes(': count')))
    cases.push({ name: `evidence: ${issue}`, failed: true });
  const failures = cases.filter((c) => c.failed).length;
  const body = cases.map((c) => `    <testcase classname="${esc(runId)}" name="${esc(c.name)}">${c.failed ? '<failure message="gate failed"/>' : ''}</testcase>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<testsuite name="performance gate" tests="${cases.length}" failures="${failures}">\n${body}\n</testsuite>\n`;
}
