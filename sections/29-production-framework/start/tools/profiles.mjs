// Builds every profile of every suite with "k6 inspect": the options are
// created and checked, but no request is sent. Fast enough for every commit.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const suites = JSON.parse(readFileSync(new URL('../config/suites.json', import.meta.url), 'utf8'));
const dummy = { SLOWSHOP_PASSWORD: 'x', QUICKPIZZA_USER: 'x', QUICKPIZZA_PASSWORD: 'x' };
let ok = true;
for (const [suite, file] of Object.entries(suites)) {
  for (const workload of ['smoke', 'load', 'stress', 'spike', 'soak']) {
    const r = spawnSync(process.env.K6_BIN ?? 'k6', ['inspect', '--include-system-env-vars', '--execution-requirements', file],
      { env: { ...process.env, ...dummy, WORKLOAD: workload }, encoding: 'utf8' });
    const pass = r.status === 0;
    ok &&= pass;
    const info = pass ? JSON.parse(r.stdout) : null;
    console.log(`${pass ? 'ok  ' : 'FAIL'} ${suite.padEnd(10)} ${workload.padEnd(6)} ${pass ? `${info.totalDuration}, up to ${info.maxVUs} VUs` : r.stderr.split('\n').find((l) => l.includes('Error')) ?? ''}`);
  }
}
process.exitCode = ok ? 0 : 1;
