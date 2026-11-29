// Closed vs open models: why VUs hide slow servers
// Target: the local delay server (support/delay_server.js, port 18030), endpoint /queue.
// /queue has 4 workers. Capacity = workers / service time.
//
// Run all four and compare http_reqs and http_req_duration:
//   k6 run -e MODEL=closed -e SERVICE_MS=100 01_closed_vs_open.js   healthy server
//   k6 run -e MODEL=closed -e SERVICE_MS=250 01_closed_vs_open.js   slow server
//   k6 run -e MODEL=open   -e SERVICE_MS=100 01_closed_vs_open.js   healthy server
//   k6 run -e MODEL=open   -e SERVICE_MS=250 01_closed_vs_open.js   slow server

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.DELAY_URL || 'http://localhost:18030';
const MODEL = __ENV.MODEL || 'closed';
const SERVICE_MS = __ENV.SERVICE_MS || '100';

// ---
// The CLOSED model: a fixed crowd of virtual users.
// Each VU sends a request, WAITS for the answer, thinks, then sends the next.
// So a new request can only start when an old one has finished.
// 10 VUs, each loop is about 100 ms response + 233 ms think = 333 ms.
// 10 / 0.333 s = 30 requests per second. But only while the server is fast.


// ---
// The OPEN model: requests ARRIVE at a rate we choose, like real traffic.
// k6 starts 30 new iterations every second, whether or not the old ones are done.
// Real users do not wait for other users before they click.
// preAllocatedVUs are the workers k6 keeps ready to carry those iterations.


// ---
// One script, two models. We pick the scenario with an environment variable,
// so the request code below is exactly the same in both runs.
// The common mistake is to compare two different scripts and blame the model.


// ---
// setup() runs once before the load. We reset the server and set how slow it is.
// 4 workers at 100 ms can serve 40 requests per second: more than our 30.
// 4 workers at 250 ms can serve only 16 per second: less than our 30.


// ---
// The same user action for both models.
// In the closed model we add think time, which sets the pace.
// In the open model the executor sets the pace, so we must NOT sleep here.
// A sleep in an arrival-rate scenario only keeps the VU busy for nothing.


// ---
// teardown() asks the server how long its line got.
// Closed model on a slow server: the line stays short, because our VUs
// slowed down together with the server. The test protected the server.
// Open model on a slow server: the line grows and grows. That is the truth.
