// The executor k6 v2 removed. Run it to see the error:
//   k6 run -q 03_externally_controlled_v2.js
// k6 v2 stops before the test starts: unknown executor type 'externally-controlled'.
// Use ramping-vus, constant-vus or constant-arrival-rate instead.
export const options = {
  scenarios: {
    x: { executor: 'externally-controlled', vus: 1, maxVUs: 2, duration: '2s' },
  },
};

export default function () {}
