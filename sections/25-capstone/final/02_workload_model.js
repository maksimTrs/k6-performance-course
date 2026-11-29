// Capstone: the workload model
// This file is a module: the gate file imports "scenarios" from it.
// Print the model without running a test:
//   k6 run -e PROFILE=load --no-usage-report 02_workload_model.js      (runs 1 iteration that prints the table)
// From sessions per hour (the brief) to iterations per second (k6).

// --- keep
// k6 can read a JSON file at init time with open(). The path is relative to this file.
const slos = JSON.parse(open('../../../capstone/slos.json'));
const PROFILE = __ENV.PROFILE || 'smoke';

// ---
// Step 1: sessions per hour -> iterations per second.
// One k6 iteration = one user session (a whole journey), so the unit is the
// same as in the brief. Divide by 3600 and add the growth ONCE.
const growth = 1 + slos.business.growth;
function perSecond(sessionsPerHour) {
  return (sessionsPerHour * growth) / 3600;
}
export const peak = {
  browse: perSecond(slos.business.peak_hour_sessions.browse), // 54000 * 1.3 / 3600 = 19.5
  buy: perSecond(slos.business.peak_hour_sessions.buy), //         7200 * 1.3 / 3600 = 2.6
  report: perSecond(slos.business.peak_hour_sessions.report), //   1800 * 1.3 / 3600 = 0.65
};

// ---
// Step 2: k6 wants whole numbers for "rate". 0.65 per second is not allowed,
// 39 per minute is. So we express every rate per MINUTE. This is the reason
// timeUnit exists.
function arrival(exec, ratePerSecond, duration, startTime) {
  const perMinute = Math.max(1, Math.round(ratePerSecond * 60));
  return {
    executor: 'constant-arrival-rate',
    exec,
    rate: perMinute,
    timeUnit: '1m',
    duration,
    startTime: startTime || '0s',
    // ---
    // Step 3: how many VUs? rate x the longest a journey may take.
    // A browse session is 3 requests; if each took a full second we would
    // need rate x 3 VUs. We pre-allocate that and allow 5 times more, so a
    // slow server shows up as slow responses first, dropped iterations second.
    preAllocatedVUs: Math.ceil(ratePerSecond * 3) + 2,
    maxVUs: Math.ceil(ratePerSecond * 15) + 10,
  };
}

// ---
// Step 4: profiles. The SAME model at different lengths. Smoke proves the
// script works. Short is for developing. Load is the peak hour, shortened
// to the time the system needs to reach a steady state. Spike adds the
// push notification: three times the browse traffic for one minute.
const profiles = {
  smoke: () => ({
    browse: { executor: 'per-vu-iterations', exec: 'browse', vus: 1, iterations: 2 },
    buy: { executor: 'per-vu-iterations', exec: 'buy', vus: 1, iterations: 1 },
    report: { executor: 'per-vu-iterations', exec: 'report', vus: 1, iterations: 1 },
  }),
  short: () => model('60s'),
  load: () => model(__ENV.DURATION || '5m'),
  spike: () => {
    const s = model('3m');
    const extra = peak.browse * (slos.business.spike_multiplier_browse - 1);
    s.browse_spike = arrival('browse', extra, '60s', '60s');
    return s;
  },
};
function model(duration) {
  return {
    browse: arrival('browse', peak.browse, duration),
    buy: arrival('buy', peak.buy, duration),
    report: arrival('report', peak.report, duration),
  };
}
export const scenarios = profiles[PROFILE]();

// ---
// Running this file alone prints the model, so the arithmetic can be
// reviewed before any load is sent. A workload model you cannot show to
// the product owner is a guess.
export const options = { vus: 1, iterations: 1 };
export default function () {
  console.log(`profile=${PROFILE} growth=${growth}`);
  for (const [name, s] of Object.entries(scenarios)) {
    console.log(`${name.padEnd(13)} ${s.executor.padEnd(22)} rate=${s.rate || '-'}/${s.timeUnit || '-'} duration=${s.duration || '-'} start=${s.startTime || '0s'} VUs=${s.preAllocatedVUs || s.vus}..${s.maxVUs || s.vus}`);
  }
  console.log(`requests/second at peak: ${(peak.browse * 3 + peak.buy * 5 + peak.report).toFixed(1)}`);
}
