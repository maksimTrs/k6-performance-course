// One config file, six test types: loading profiles from JSON
// Run:  k6 run 08_profiles.js                        (smoke, the default)
//       k6 run -e PROFILE=load 08_profiles.js
//       k6 run -e PROFILE=breakpoint -e BASE_URL=http://localhost:3343 08_profiles.js
//       k6 run -e PROFILE=typo 08_profiles.js          (read the error)
//       k6 run -e PROFILE=stress -e PROFILES_FILE=./08_profiles.quick.json 08_profiles.js

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};

// ---
// So far there are six files with the same journey copied into each one.
// Change the journey and you must change six files. The fix: one script,
// and the six load shapes in a data file.
// open() reads a file from disk. It works ONLY in init code (outside any
// function), because k6 must know all files before the test starts.
// The path is relative to this script, not to where you run k6 from.


// ---
// Pick the profile by name from an environment variable.
// Default to smoke: when somebody runs the file with no arguments, the
// safe thing happens, not a breakpoint test.
// Fail with a clear message on a wrong name. Without this check a typo
// crashes later with "Cannot read property 'scenario' of undefined",
// which does not say what went wrong or which names are allowed.


// ---
// Build the options from the profile. Each profile holds one scenario
// (the load shape) and its own thresholds, because "pass" means something
// different for a smoke test and a stress test.
// The scenario is named after the profile, and every metric is tagged
// with test_type, so results from different test types never get mixed
// up in a dashboard.


// ---
// One detail differs between profiles: think time. The breakpoint profile
// drives a request rate, so it must not sleep. The profile says so with
// "thinkTime": false. Everything else pauses like a real user.


// ---
// The journey, written once.


// ---
// What this buys you:
//   - a new test type is a few lines of JSON, no code
//   - the same file works for another environment: point PROFILES_FILE at
//     a file with that environment's numbers (08_profiles.quick.json is
//     the six shapes squeezed into seconds, for trying the script)
//   - a pipeline picks the test with one variable: PROFILE=smoke on every
//     commit, PROFILE=load at night
// The framework section grows this idea into a small framework.
