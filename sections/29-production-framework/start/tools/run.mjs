// The one way to start a run: node tools/run.mjs <profile>
// It gives the run a name, a folder of its own, starts k6, and writes the verdict.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { evaluateFile } from './evaluate.mjs';
import { junitXml } from './junit.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// --- keep
// Which profile, which suite. Only known names are accepted.
function refuse(message) { console.error(`run refused: ${message}`); process.exit(2); }
const PROFILES = ['smoke', 'load', 'stress', 'spike', 'soak'];
const workload = process.argv[2] ?? 'smoke';
if (!PROFILES.includes(workload)) refuse(`unknown profile "${workload}". Known: ${PROFILES.join(', ')}`);
const suiteName = process.env.SUITE ?? 'slowshop';
const suites = JSON.parse(readFileSync(resolve(root, 'config/suites.json'), 'utf8'));
if (!Object.hasOwn(suites, suiteName)) refuse(`unknown SUITE "${suiteName}". Known: ${Object.keys(suites).join(', ')}`);

// --- keep
// A run id and a fresh folder for it. mkdir without "recursive" fails if the
// folder exists: a repeated run id can never overwrite an earlier run's evidence.
const runId = process.env.RUN_ID ?? `${suiteName}-${workload}-${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')}-${randomUUID().slice(0, 6)}`;
if (!/^[a-zA-Z0-9_-]{1,80}$/.test(runId)) refuse(`invalid RUN_ID "${runId}"`);
const resultDir = resolve(root, 'results', runId);
mkdirSync(resolve(root, 'results'), { recursive: true });
try { mkdirSync(resultDir); } catch { refuse(`results/${runId} already exists: a run never overwrites earlier evidence`); }

// --- keep
// The environment for k6. On the local target only, the runner fills in the
// PUBLIC demo passwords of the training apps. Anywhere else they must come
// from the pipeline's secret store.
const local = (process.env.TARGET_ENV ?? 'local') === 'local';
const demoSecrets = local ? { SLOWSHOP_PASSWORD: 'Passw0rd!', QUICKPIZZA_USER: 'default', QUICKPIZZA_PASSWORD: '12345678' } : {};
// The k6 web dashboard is switched on without a web server (port -1): at the
// end it writes a self-contained HTML report into the run's folder.
const env = {
  ...demoSecrets, K6_WEB_DASHBOARD: 'true', K6_WEB_DASHBOARD_PORT: '-1', K6_WEB_DASHBOARD_PERIOD: '2s',
  ...process.env, K6_WEB_DASHBOARD_EXPORT: resolve(resultDir, 'report.html'),
  WORKLOAD: workload, RUN_ID: runId, RESULT_DIR: resultDir,
};

// --- keep
// The k6 command. With OTEL=true the metrics also stream to OpenTelemetry,
// tagged with the run id, so Grafana can show exactly this run.
// The console log of the run (slow-journey bookmarks, errors) goes to a file
// in the run's folder, so it is kept with the rest of the evidence.
const args = ['run', '--log-output', `file=${resolve(resultDir, 'k6.log')}`];
if (process.env.OTEL === 'true') args.push('-o', 'opentelemetry', '--tag', `testid=${runId}`);
args.push(suites[suiteName]);
console.log(`run ${runId}: ${suiteName} ${workload} -> results/${runId}`);
const child = spawn(process.env.K6_BIN ?? 'k6', args, { cwd: root, env, stdio: 'inherit' });
child.on('error', (error) => { console.error(`Cannot start k6: ${error.message}`); process.exitCode = 1; });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));

// --- keep
// When k6 ends: check the evidence, write gate.json, and keep k6's exit code.
// A pass needs exit code zero AND no evidence issue.
child.on('close', (code, signal) => {
  let issues = [];
  let summary = null;
  try {
    issues = evaluateFile(resolve(resultDir, 'summary.json'), resolve(resultDir, 'manifest.json'));
    summary = JSON.parse(readFileSync(resolve(resultDir, 'summary.json'), 'utf8'));
  } catch { issues.push('Missing or invalid summary: the run proves nothing'); }
  // The info and error lines of the run, from its log file, so nobody has to
  // open it to see where the run pointed or why it failed. Warnings (the
  // slow-journey bookmarks) stay in the file.
  try {
    for (const line of readFileSync(resolve(resultDir, 'k6.log'), 'utf8').split('\n'))
      if (line.includes('level=error') || line.includes('level=info'))
        console.error(`k6: ${(/msg="(.*?)(\\n|")/.exec(line) ?? [])[1] ?? line}`);
  } catch { /* no log: k6 never started */ }
  const passed = code === 0 && !signal && issues.length === 0;
  writeFileSync(resolve(resultDir, 'gate.json'), JSON.stringify({ runId, k6ExitCode: code, signal, issues, passed }, null, 2));
  writeFileSync(resolve(resultDir, 'junit.xml'), junitXml(runId, summary, issues));
  console.log(passed ? `GATE PASSED  ${runId}` : `GATE FAILED  ${runId}\n  ${issues.join('\n  ')}`);
  process.exitCode = passed ? 0 : (code || 1);
});
