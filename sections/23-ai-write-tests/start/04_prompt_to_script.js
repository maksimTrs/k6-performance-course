// Prompt to script: the golden answer.
// The prompt is in ai/prompts/04_prompt_to_script.md. This file is what a good
// answer looks like. We wrote it by hand and ran it, so we can judge the AI's version.
//   k6 run sections/23-ai-write-tests/final/04_prompt_to_script.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

// ---
// Nothing about the target is hard-coded. The prompt said "local QuickPizza",
// so the default is localhost, and one -e flag points the test somewhere else.
// The trap: AI likes to write the public demo URL. Never load test a site you do not own.


// ---
// The prompt asked for "5 orders per second". A rate is an OPEN model:
// constant-arrival-rate starts 5 iterations every second, however slow the server is.
// The trap: constant-vus with 5 VUs is NOT 5 per second. It slows down when the server does.

  // ---
  // The prompt gave two pass/fail numbers. Thresholds turn them into an exit code.
  // dropped_iterations is the honest one: if k6 could not start an iteration on time,
  // the test did not apply the load we asked for.


// ---
// Log in once per VU, not once per iteration. A real user does not log in before
// every click. The token lives in a VU-level variable: each VU has its own copy.


// ---
// One iteration = one order. The pizza id comes from THIS response and goes into
// the rating: that is correlation. A check proves the body is a pizza, not only "200".


  // ---
  // Think time: the user reads the recommendation before rating it.
  // In an arrival-rate test sleep does not change the rate; it keeps each VU realistic
  // and is the reason we pre-allocated more than 5 VUs.
