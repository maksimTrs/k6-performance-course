// JSON files and SharedArray: why memory matters
// First create the data file (100,000 users, about 14 MB):
//   k6 run -e ROWS=100000 make_big_users_json.js
// Then measure both ways. /usr/bin/time -v prints "Maximum resident set size" = peak memory.
//   /usr/bin/time -v k6 run -e MODE=plain  03_sharedarray_json.js 2>&1 | grep -E "Maximum resident|users loaded"
//   /usr/bin/time -v k6 run -e MODE=shared 03_sharedarray_json.js 2>&1 | grep -E "Maximum resident|users loaded"

// --- keep
// Imports. SharedArray lives in k6/data.
import { sleep } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

const MODE = __ENV.MODE || 'shared';

// --- keep
// 20 VUs for 10 seconds, and no HTTP at all. This lesson measures the load generator.
export const options = { vus: Number(__ENV.VUS || 20), duration: '10s' };

// ---
// The init context runs once PER VU. This code is not shared: 20 VUs run it 20 times.
// The plain way reads and parses the file in every VU, so with 20 VUs there are 20 full copies
// of 100,000 users in memory. Memory grows with the VU count. That is the problem.
function loadPlain() {
  return JSON.parse(open('./data/big-users.json'));
}

// ---
// SharedArray takes a name and a function that returns an array. k6 runs the function
// ONCE, stores the result once, and gives every VU a read-only view of it.
// Rules: the function must return an array, and the SharedArray must be created here
// in the init context, never inside the default function.
function loadShared() {
  return new SharedArray('users', function () {
    return JSON.parse(open('./data/big-users.json'));
  });
}

const users = MODE === 'plain' ? loadPlain() : loadShared();

export default function () {
  // ---
  // Using it looks the same either way: index into it, read .length.
  // Each access to a SharedArray hands you a COPY of that one element, so reading one
  // row is cheap. What you must not do is copy the whole thing (users.slice(), [...users],
  // users.filter(...)) inside the default function: that rebuilds a private copy per VU.
  const user = users[(exec.vu.idInTest * 7919 + exec.vu.iterationInScenario) % users.length];
  if (exec.vu.idInTest === 1 && exec.vu.iterationInScenario === 0) {
    console.log(
      `mode=${MODE}: ${users.length} users loaded, VU 1 picked ${user.username} from ${user.city}`,
    );
  }

  // ---
  // Read-only means read-only. The rows of a SharedArray are frozen: assigning to one
  // throws "Cannot assign to read only property". An uncaught error like that ends the
  // iteration at once, before the sleep, so the VU would spin in a tight error loop.
  // If you need to change a row, copy it first: { ...user, city: 'Changed' }.
  if (MODE === 'shared' && exec.vu.idInTest === 1 && exec.vu.iterationInScenario === 0) {
    try {
      user.city = 'Changed';
    } catch (e) {
      console.log(`cannot modify shared data: ${e.message}`);
    }
    const mine = { ...user, city: 'Changed' };
    console.log(
      `a private copy is fine: ${mine.username} now in ${mine.city}, shared row still ${users[0].city}`,
    );
  }
  sleep(1);
}
