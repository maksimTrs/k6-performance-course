// Thresholds per tag, per URL, per scenario
// One global p(95) hides a slow endpoint behind many fast ones.
// A threshold can look at only the samples with a certain tag:
//   'metric{tag:value}': [rules]
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 08_thresholds_per_tag.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// ---
// Two scenarios with different jobs, so we have a `scenario` tag to filter on.


// ---
// Per SCENARIO: shoppers must be fast, the report may take up to a second.
// Per URL: the url tag holds the full address. Fine for a fixed URL.
// Per custom TAG: every request we marked type=api, whatever its URL.
// Per system tag: method and status work the same way.


// ---
// Two tags in one filter mean AND: POST requests inside the shoppers scenario.
// And a trick: a threshold with an EMPTY list judges nothing, but it makes
// k6 print that slice in the summary. Use it to look before you set a limit.


// ---
// Keep the global rule too. The tagged rules sit next to it, not instead of it.


// ---
// The shopper: a plain page-data request and an API call we tag type=api.


// ---
// The report: a slow endpoint, 500 ms on purpose. In the global numbers it
// drags p(95) up. In its own slice it is judged against its own limit.
