// HAR to k6: the golden answer.
// Input: ai/samples/quickpizza-session.har (16 requests recorded by ai/samples/make_har.py).
// Prompt: ai/prompts/06_har_to_k6.md.
//   k6 run sections/23-ai-write-tests/final/06_har_to_k6.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';

// --- keep
// Where the recording was made. The HAR has this host in every URL; the script has it once.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// ---
// A recording is ONE user. The load is a decision the HAR cannot make,
// so it is small here and comes from the environment in a real test.


// ---
// The HAR has 9 static requests (page, png, js). A browser loads them in parallel
// and then caches them. We keep the page plus two files as one batch, so the test
// still touches the static path, and drop the rest. Say this choice out loud in review.


  // ---
  // The recording has username "har_user_1763..." in it. Replaying it gives
  // "username already taken" from the second iteration on. Every iteration needs its own user.

    // ---
    // Correlation 1. The recorded header was "Authorization: Token FBdbhZhiEHxQZLkS".
    // That token belongs to the recorded user. Take the token from THIS login instead.

    // ---
    // Correlation 2. The recording rated pizza_id 9737. Rate the pizza we just got.
