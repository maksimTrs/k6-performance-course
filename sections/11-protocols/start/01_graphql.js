// GraphQL over HTTP
// Target: the local http-lab server (servers/docker-compose.yml), POST http://localhost:18201/graphql
// Run:    k6 run 01_graphql.js

// --- keep
// Already in the start file. Not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const URL = __ENV.GRAPHQL_URL || 'http://localhost:18201/graphql';

// ---
// GraphQL has no "404" or "400" for a wrong query. It answers HTTP 200
// and puts the problem in an "errors" array in the body.
// So http_req_failed stays at 0 % while every answer is wrong.
// We count GraphQL errors ourselves, in our own Rate metric,
// and we put a threshold on it. This is the gate for a GraphQL test.


// ---
// Every GraphQL call is a POST to the SAME url. Without help, k6 shows one
// line for all of them and you cannot tell the slow query from the fast one.
// This helper sends the query and tags the request with the OPERATION name,
// so each operation gets its own timing.
// It also parses the body once and records if "errors" was present.


// ---
// The queries live at the top of the file as plain text.
// We use VARIABLES ($vegetarian, $id) and never glue values into the text.
// Glued values make every request a different string, which defeats
// server-side query caching and is how injection bugs start.


// ---
// The user journey: list pizzas, open one from the list, rate it.
// We ask only for the fields we need. That is the point of GraphQL,
// and it is also why response size depends on the QUERY, not on the URL.
// The id for the second call comes from the first answer (correlation).


  // ---
  // A mutation changes data. It is still a POST to the same URL.
  // We check the VALUE that came back, not only that something came back.


// ---
// Proof of the trap, once, after the test: a rating of 9 stars is not valid.
// Look at the output: the HTTP status is 200 and the body has "errors".
// A test that only checks "status is 200" would call this a success.
