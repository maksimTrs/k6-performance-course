// Proves the gate works both ways against the real SlowShop: a healthy smoke
// must pass, and a run with a wrong password must FAIL with k6 exit code 99.
import { spawnSync } from 'node:child_process';
const cases = [
  { name: 'healthy', env: {}, expected: 0 },
  { name: 'wrong-password', env: { SLOWSHOP_PASSWORD: 'not-the-password' }, expected: 99 },
];
let ok = true;
for (const c of cases) {
  const r = spawnSync(process.execPath, ['tools/run.mjs', 'smoke'], { env: { ...process.env, ...c.env, RUN_ID: `verify-${c.name}-${Date.now()}` }, stdio: 'ignore' });
  const pass = r.status === c.expected;
  ok &&= pass;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${c.name}: exit ${r.status} (expected ${c.expected})`);
}
process.exitCode = ok ? 0 : 1;
