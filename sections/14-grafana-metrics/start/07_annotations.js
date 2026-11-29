// Annotations: marking test start and end
// Run:
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=annot-demo -e TESTID=annot-demo 07_annotations.js
// Then open any dashboard: a shaded band marks the test, on every panel.
// Check it through the API:  curl -s 'localhost:3000/api/annotations?tags=testid:annot-demo&limit=1'
//
// A CPU graph with a bump on it means nothing until you know a test ran
// right then. An annotation is a note pinned to a moment in time. k6
// writes it itself, through Grafana's HTTP API.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const GRAFANA_URL = __ENV.GRAFANA_URL || 'http://localhost:3000';
const TESTID = __ENV.TESTID || 'annot-demo';

// On the course box Grafana needs no login. On a real Grafana create a
// service account token and pass it:  -e GRAFANA_TOKEN=glsa_...
// Never write the token into the script.
const GRAFANA_HEADERS = { 'Content-Type': 'application/json' };
if (__ENV.GRAFANA_TOKEN) GRAFANA_HEADERS.Authorization = `Bearer ${__ENV.GRAFANA_TOKEN}`;

export const options = {
  vus: 4,
  duration: '30s',
};

// ---
// setup() runs once, before the first virtual user starts. That is the
// moment to write "test started".
// The body has three parts: time in MILLISECONDS (Date.now() already is),
// tags, and a text. The tag "k6" is what the course dashboards look for;
// the testid tag lets you find this exact run later.
// With no dashboardUID in the body this is an organisation-wide
// annotation: it can show on every dashboard, not just one.

  // ---
  // Never let the note-taking break the test. If Grafana is down, say so
  // and carry on. Whatever setup() returns is handed to the default
  // function and to teardown(); we pass the annotation id along.


// ---
// The test itself: unchanged by any of this.


// ---
// teardown() runs once, after the last virtual user finished. We go
// back to the SAME annotation and give it an end time. A note with a
// start and an end is drawn as a band across the graph: you see at a
// glance which part of the CPU line was "during the test".
// PATCH changes only the fields we send.


// ---
// One thing to know: setup() and teardown() requests are real k6
// requests, so they are counted in http_reqs with the tag
// group="::setup" or "::teardown". Two extra requests do not matter in a
// test of thousands. If they must not be counted, mark the start and end
// from the shell or the CI pipeline with curl instead (07_annotate.sh).
