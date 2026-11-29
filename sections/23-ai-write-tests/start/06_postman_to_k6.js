// Postman collection to k6: the golden answer.
// Input: ai/samples/quickpizza.postman_collection.json (2 folders, 4 requests).
// Prompt: ai/prompts/06_postman_to_k6.md.
//   k6 run sections/23-ai-write-tests/final/06_postman_to_k6.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';

// ---
// Collection variables become one object. {{baseUrl}} and {{password}} had values
// in the collection; they move to the environment so no value lives in the script.
// {{username}}, {{token}} and {{pizzaId}} were set by scripts: they become plain variables.


// ---
// Postman runs the collection once. k6 needs a load shape and pass/fail rules.
// The collection had a test "answers in under 500 ms" on ONE response.
// For load that becomes a threshold on a percentile, not a check on each response.


// ---
// One helper keeps the request names from the collection as the `name` tag,
// so the k6 results use the words the team already knows from Postman.

  // ---
  // The pre-request script was: username = 'pm_user_' + Date.now().
  // With many VUs two of them can share a millisecond, so add the VU and iteration.


  // ---
  // A folder becomes a group. Each pm.test becomes a check with the same words.
  // pm.collectionVariables.set('token', ...) becomes a normal assignment.
