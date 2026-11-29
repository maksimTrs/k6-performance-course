// After k6 has finished: is the evidence complete? k6's thresholds judge the
// numbers; this judges whether the numbers can be trusted at all.
import { readFileSync } from 'node:fs';

export function evaluate(summary, journeys, expectedGateMetrics = []) {
  const issues = [];
  const metrics = summary.metrics ?? {};
  // ---
  // Every gate the scenario promised must be in the summary. A gate that is
  // missing (switched off, renamed, never reached) can never count as a pass.

  // ---
  // Every journey that started must have finished. A journey that started and
  // never finished is a hole in the evidence.

  // ---
  // And every failed threshold, by name.


// --- keep
// Reads the two files of a run and checks them.
export function evaluateFile(summaryPath, manifestPath) {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (!Array.isArray(manifest.journeys) || !manifest.journeys.length) throw new Error('Missing suite metadata');
  if (!Array.isArray(manifest.expectedGateMetrics) || !manifest.expectedGateMetrics.length) throw new Error('Missing gate metadata');
  return evaluate(JSON.parse(readFileSync(summaryPath, 'utf8')), manifest.journeys, manifest.expectedGateMetrics);
}
