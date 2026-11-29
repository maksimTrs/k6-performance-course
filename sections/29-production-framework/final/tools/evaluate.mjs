// After k6 has finished: is the evidence complete? k6's thresholds judge the
// numbers; this judges whether the numbers can be trusted at all.
import { readFileSync } from 'node:fs';

export function evaluate(summary, journeys, expectedGateMetrics = []) {
  const issues = [];
  const metrics = summary.metrics ?? {};
  // ---
  // Every gate the scenario promised must be in the summary. A gate that is
  // missing (switched off, renamed, never reached) can never count as a pass.
  for (const name of expectedGateMetrics)
    if (!Object.keys(metrics[name]?.thresholds ?? {}).length) issues.push(`Missing threshold evidence: ${name}`);
  // ---
  // Every journey that started must have finished. A journey that started and
  // never finished is a hole in the evidence.
  const count = (name) => metrics[name]?.values?.count ?? 0;
  for (const journey of journeys) {
    const filter = `{phase:measure,journey:${journey}}`;
    const started = count(`journey_started${filter}`);
    const completed = count(`journey_completed${filter}`);
    if (started < 3) issues.push(`${journey}: fewer than 3 starts`);
    if (completed !== started) issues.push(`${journey}: ${started - completed} journeys never finished`);
  }
  // ---
  // And every failed threshold, by name.
  for (const [name, metric] of Object.entries(metrics))
    for (const [rule, gate] of Object.entries(metric.thresholds ?? {}))
      if (!gate.ok) issues.push(`${name}: ${rule}`);
  return issues;
}

// --- keep
// Reads the two files of a run and checks them.
export function evaluateFile(summaryPath, manifestPath) {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (!Array.isArray(manifest.journeys) || !manifest.journeys.length) throw new Error('Missing suite metadata');
  if (!Array.isArray(manifest.expectedGateMetrics) || !manifest.expectedGateMetrics.length) throw new Error('Missing gate metadata');
  return evaluate(JSON.parse(readFileSync(summaryPath, 'utf8')), manifest.journeys, manifest.expectedGateMetrics);
}
