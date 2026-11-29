// From an OpenAPI file to a test suite: the golden answer.
// Input: apps/quickpizza/quickpizza-openapi.yaml. Prompt: ai/prompts/05_openapi_to_suite.md.
// One file, two scenarios: a contract pass over every operation we care about,
// then a small load on the journey the spec implies.
//   k6 run sections/23-ai-write-tests/final/05_openapi_suite.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';

// --- keep
// Target and the documented demo login. Both can be replaced from the command line.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// ---
// Two scenarios, one after the other. `exec` picks the function each one runs.
// The contract pass is 1 VU, 1 iteration: it answers "does the API match the spec".
// The journey starts after it (startTime) and answers "is it fast enough".

  // ---
  // A threshold per scenario, using the scenario tag k6 adds by itself.
  // The contract pass must be perfect. The journey has a latency budget.


// ---
// One helper for every call. The `name` tag is the PATH TEMPLATE from the spec
// ("/api/ratings/{id}"), never the real URL. Without it every id becomes its own
// metric series. `responseCallback` tells k6 which statuses are expected, so a
// documented 404 does not count as a failed request.


// ---
// The spec says which operations need the authToken security scheme.
// registerUser + loginUser give us a token, exactly as the spec describes.


// ---
// The contract pass: every operation once, with the status the spec documents,
// including the negative cases an AI tends to skip (401 without a token, 404 for a missing id).


// ---
// The journey: the order a real client calls these operations in, with think time.
// A spec lists operations; it does not say which ones are popular. That mix is a
// decision for a human with production data, so the prompt asks the AI to say what it assumed.
