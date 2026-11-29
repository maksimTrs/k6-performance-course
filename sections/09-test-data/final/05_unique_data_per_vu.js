// One row per VU: execution.vu.idInTest, scenario.iterationInTest
// Run: k6 run 05_unique_data_per_vu.js
// Count the picks afterwards (each row must appear exactly once in the second scenario):
//   k6 run 05_unique_data_per_vu.js 2>&1 | grep -o 'once: row [0-9]*' | sort | uniq -c | sort -rn | head -3

// --- keep
// Imports. k6/execution tells the script where it is in the test.
import { sleep } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

// --- keep
// 20 rows of data, built in code so the lesson has no file to open.
const rows = new SharedArray('rows', function () {
  const out = [];
  for (let i = 0; i < 20; i++) out.push({ row: i, username: `seat_${String(i).padStart(2, '0')}` });
  return out;
});

// ---
// Two scenarios, two different promises about data.
// "sticky": 4 VUs, each keeps ONE row for the whole test. A user stays the same user.
// "once":   20 iterations shared by 4 VUs, each row used EXACTLY once in the whole test.
//           That is what you need for data that is consumed: one-time coupons, new sign-ups.
export const options = {
  scenarios: {
    sticky: { executor: 'constant-vus', vus: 4, duration: '3s', exec: 'stickyUser' },
    once: {
      executor: 'shared-iterations',
      vus: 4,
      iterations: 20,
      startTime: '4s',
      exec: 'useOnce',
    },
  },
};

export function stickyUser() {
  // ---
  // exec.vu.idInTest is the VU's number across the whole test, starting at 1.
  // Minus one gives an array index. The same VU always lands on the same row.
  // The ids are unique across the WHOLE test, all scenarios together. This file has
  // 8 VUs in total, so this scenario's four may be numbered 1, 2, 3 and 8. Unique, yes.
  // Neatly 1 to 4, no. Trap: __VU restarts per load generator in distributed and cloud
  // runs, so two machines both have a "VU 1". idInTest is unique across all of them.
  const mine = rows[(exec.vu.idInTest - 1) % rows.length];
  console.log(
    `sticky: VU ${exec.vu.idInTest} iteration ${exec.vu.iterationInScenario} -> ${mine.username}`,
  );
  sleep(1);
}

export function useOnce() {
  // ---
  // exec.scenario.iterationInTest is a counter shared by ALL VUs of the scenario:
  // 0, 1, 2 ... and no two iterations ever get the same number.
  // Used as the index, every iteration takes the next unused row.
  const index = exec.scenario.iterationInTest;

  // ---
  // Never wrap around silently here. If the test needs more rows than the file has,
  // a modulo would start reusing rows and "unique" would quietly stop being true.
  // Stop the test with a clear message instead.
  // Sizing rule: rows needed = iterations the scenario will run. shared-iterations
  // tells you that number exactly; for a duration-based test estimate rate x duration
  // and bring spare rows, or give each VU its own slice of the file:
  //   index = (idInTest - 1) * rowsPerVU + iterationInScenario
  if (index >= rows.length) {
    exec.test.abort(`out of test data: iteration ${index} but only ${rows.length} rows`);
  }
  const row = rows[index];
  console.log(`once: row ${row.row} (${row.username}) taken by VU ${exec.vu.idInTest}`);
  sleep(0.2);
}
