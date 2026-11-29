// Groups and group_duration; async groups
// group() puts a name on a block of steps: "login", "checkout".
// Every sample made inside gets a `group` tag, and k6 records how long
// the whole block took in the metric group_duration.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 10_groups_async.js
//   k6 run -e MODE=then 10_groups_async.js                                   the old trap
//   k6 run -e MODE=then  --features async-metric-context 10_groups_async.js  fixed by the feature flag
//   k6 run -e MODE=await --features async-metric-context 10_groups_async.js  async groups
//   k6 features                                                              lists the flags of your k6

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check, group } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const MODE = __ENV.MODE || 'sync';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// ---
// The group tag is the path of group names, joined with "::".
// A top-level group "order" has the tag "::order".
// A group "rate" inside it has the tag "::order::rate".
// Requests outside any group have an empty group tag.
// The empty thresholds only make k6 print each slice in the summary,
// so we can count how many requests landed in each group.


// ---
// A plain group. group() returns whatever the function inside returns,
// so we can hand a value from one group to the next step.


// ---
// Nested groups. Use groups for user-level steps, a handful per script.
// The common mistake is one group per request. That only repeats the url
// tag under another name and doubles your time series.


// ---
// The old trap. The group function returns right after it STARTS the async
// request. The .then() callback runs later, when the group is already closed.
// So without the feature flag the request in the callback has NO group tag:
// the "order" group shows 1 request per iteration instead of 2.
// With --features async-metric-context k6 carries the group into the
// callback and the count is right. group_duration is still too short here,
// because nobody waited for the promise. That needs the async group below.


// ---
// Async groups, new in k6 v2.3 behind the same feature flag.
// The function is async, we await inside it, and we await the group itself.
// Without the flag k6 refuses this with a clear error, so nothing is mis-tagged
// silently. group_duration now covers the awaited time: about 200 ms here.


// ---
// One default function, three modes. It is async so it can await the group.
