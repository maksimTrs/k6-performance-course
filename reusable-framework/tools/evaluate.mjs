import { readFileSync } from 'node:fs';
export function evaluate(summary, journeys, expectedGateMetrics = []) {
  const issues = [];
  const metrics = summary.metrics ?? {};
  for (const name of expectedGateMetrics)
    if (!Object.keys(metrics[name]?.thresholds ?? {}).length) issues.push(`Missing threshold evidence: ${name}`);
  const count = name => metrics[name]?.values?.count ?? 0;
  for (const journey of journeys) {
    const filter = `{phase:measure,journey:${journey}}`;
    const started = count(`journey_started${filter}`);
    const completed = count(`journey_completed${filter}`);
    if (started < 3) issues.push(`${journey}: fewer than 3 starts`);
    if (completed !== started) issues.push(`${journey}: ${started-completed} incomplete journeys`);
  }
  for (const [name,metric] of Object.entries(metrics))
    for (const [rule,gate] of Object.entries(metric.thresholds ?? {}))
      if (!gate.ok) issues.push(`${name}: ${rule}`);
  return issues;
}
export function evaluateFile(path, manifestPath) {
  const manifest = JSON.parse(readFileSync(manifestPath,'utf8'));
  if (!Array.isArray(manifest.journeys) || !manifest.journeys.length) throw new Error('Missing suite metadata');
  if (!Array.isArray(manifest.expectedGateMetrics) || !manifest.expectedGateMetrics.length) throw new Error('Missing gate metadata');
  return evaluate(JSON.parse(readFileSync(path,'utf8')),manifest.journeys,manifest.expectedGateMetrics);
}
