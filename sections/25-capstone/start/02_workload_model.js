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


// ---
// Step 2: k6 wants whole numbers for "rate". 0.65 per second is not allowed,
// 39 per minute is. So we express every rate per MINUTE. This is the reason
// timeUnit exists.

    // ---
    // Step 3: how many VUs? rate x the longest a journey may take.
    // A browse session is 3 requests; if each took a full second we would
    // need rate x 3 VUs. We pre-allocate that and allow 5 times more, so a
    // slow server shows up as slow responses first, dropped iterations second.


// ---
// Step 4: profiles. The SAME model at different lengths. Smoke proves the
// script works. Short is for developing. Load is the peak hour, shortened
// to the time the system needs to reach a steady state. Spike adds the
// push notification: three times the browse traffic for one minute.


// ---
// Running this file alone prints the model, so the arithmetic can be
// reviewed before any load is sent. A workload model you cannot show to
// the product owner is a guess.
