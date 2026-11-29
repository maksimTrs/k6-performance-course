import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { evaluateFile } from './evaluate.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)),'..');
const workload = process.argv[2] ?? 'smoke';
if (!['smoke','load','stress','spike','soak'].includes(workload)) throw new Error('Unsupported workload');
const runId = process.env.RUN_ID ?? `run-${randomUUID()}`;
if (!/^[a-zA-Z0-9_-]{1,80}$/.test(runId)) throw new Error('Invalid RUN_ID');
const resultDir = resolve(root,'results',runId);
// A repeated run ID must never silently overwrite the evidence of an earlier run.
mkdirSync(resolve(root,'results'),{recursive:true});
mkdirSync(resultDir,{recursive:false});
const local = (process.env.TARGET_ENV ?? 'local') === 'local';
const env = {...process.env, ...(local ? {CLIENT_ID:'demo-client',CLIENT_SECRET:'demo-secret'} : {}),
  ...process.env,WORKLOAD:workload,RUN_ID:runId,RESULT_DIR:resultDir};
const args = ['run'];
if (process.env.PROMETHEUS_RW === 'true') args.push('-o','experimental-prometheus-rw');
const suiteName = process.env.SUITE ?? 'commerce';
const suites = JSON.parse(readFileSync(resolve(root,'config/suites.json'),'utf8'));
if (!Object.hasOwn(suites,suiteName)) throw new Error('Unknown SUITE');
args.push(suites[suiteName]);
const child = spawn(process.env.K6_BIN ?? 'k6',args,{cwd:root,env,stdio:'inherit'});
child.on('error',error=>{ console.error(`Cannot start k6: ${error.message}`); process.exitCode=1; });
for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>child.kill(signal));
child.on('close',(code,signal)=>{
  let issues=[];
  try { issues=evaluateFile(resolve(resultDir,'summary.json'),resolve(resultDir,'manifest.json')); }
  catch { issues.push('Missing or invalid summary: run is inconclusive'); }
  const status={k6ExitCode:code,signal,issues,passed:code===0 && !signal && issues.length===0};
  writeFileSync(resolve(resultDir,'gate.json'),JSON.stringify(status,null,2));
  if (issues.length) console.error(issues.join('\n'));
  process.exitCode=status.passed ? 0 : (code || 1);
});
