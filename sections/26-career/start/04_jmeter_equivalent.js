// The k6 translation of 04_sample_plan.jmx, element by element.
// The JMeter plan: Thread Group (10 threads, ramp-up 10 s, run 25 s), CSV Data Set (users.csv),
// HTTP Request Defaults, POST login + JSON Extractor (token), GET quotes, POST pizza,
// Response Assertions, Constant Timer 1 s.
// Run: k6 run 04_jmeter_equivalent.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';

// ---
// HTTP Request Defaults + User Defined Variables -> plain constants.
// JMeter's -Jhost=... becomes -e BASE_URL=... and is read from __ENV.


// ---
// CSV Data Set Config -> SharedArray. The file is read once in init code
// and shared read-only by every VU, like JMeter's "sharing mode: all threads".
// open() only works here, outside the functions.


// ---
// Thread Group -> one scenario. 10 threads with ramp-up 10 s is a ramp from
// 0 to 10 VUs; "duration 25 s" is the hold stage after it.
// Assertions that should fail the build -> thresholds (JMeter needs a plugin or a script for this).


// ---
// setUp Thread Group -> setup(). Runs once before the load.
// The CSV users must exist, so register them; a user that already exists is fine.
// responseCallback tells k6 that 201 and 400 are both expected here, so a rerun
// does not count ten failed requests.

  // ---
  // ${username} from the CSV -> pick a row. JMeter hands each thread the next
  // line; here VU 1 takes row 0, VU 2 row 1, so no two VUs share a user.


  // ---
  // Transaction Controller -> group(). HTTP Sampler -> http.post.
  // JSON Extractor ($.token) -> res.json('token'): an ordinary variable,
  // no post-processor and no ${token} string replacement.


  // ---
  // HTTP Header Manager -> a headers object. Two samplers under one
  // controller -> two calls inside one group.


  // ---
  // Constant Timer 1000 ms -> sleep(1). In JMeter a timer runs before each
  // sampler in scope; in k6 the pause happens exactly where you write it.
