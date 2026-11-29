// Exemplars: clicking from a graph to a trace
// Run:
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=exemplar-demo-1 11_exemplars.js
//   ./11_show_exemplars.sh
// Then: dashboard "SlowShop service" > panel "Duration: percentiles".
// The small dots on the lines are exemplars. Hover one > "Query with Tempo".
//
// A metric is a count: "37 requests took between 250 and 500 ms".
// Which 37? A metric cannot say. An exemplar is one real example kept
// next to that count: a trace id. It is the door from a graph to a trace.

// --- keep
// Setup that is not typed on camera.
import { sleep } from 'k6';
import { browse, setFault } from './lib/shop.js';
import { contextHeaders, testId } from './lib/context.js';

// ---
// Exemplars are made by the SERVER, not by k6: SlowShop's OpenTelemetry
// agent attaches the current trace id when it records a request's
// duration. k6's own metrics carry no exemplars (a k6 Trend has no trace
// to point at). So nothing in this script creates them. The script only
// has to cause requests with different speeds, so there are dots at
// different heights to click.
export const options = {
  scenarios: {
    browse: { executor: 'constant-vus', exec: 'browseJourney', vus: 8, duration: '60s' },
    // ---
    // A little chaos in the middle: 15 seconds of a slow supplier, so a
    // few dots sit far above the rest. Those are the ones you would
    // click in real life: "show me one of THOSE".
    blip: { executor: 'per-vu-iterations', exec: 'blip', vus: 1, iterations: 1, startTime: '20s', maxDuration: '30s' },
  },
};

// ---
// The baggage still matters here: it puts our testid on the spans, so
// after the click you can check in the trace that the request really
// came from this run and not from someone else's test.
export function browseJourney() {
  browse(() => contextHeaders().headers);
  sleep(0.3);
}

export function blip() {
  setFault('slow_supplier', true, { baggage: `testid=${testId()},scenario=blip` });
  sleep(15);
  setFault('slow_supplier', false, { baggage: `testid=${testId()},scenario=blip` });
}

export function teardown() {
  setFault('slow_supplier', false);
}

// ---
// Four things must all be true for a dot to appear. When there are no
// dots, check them in this order:
//   1. the app records trace ids with its metrics   (the Java agent does, for histograms)
//   2. the pipeline keeps them                      (OTLP to Prometheus: yes)
//   3. Prometheus stores them                       (--enable-feature=exemplar-storage)
//   4. the panel asks for them                      (query option "Exemplars" switched on)
// and Grafana must know which label is the trace id and which data
// source opens it: Prometheus data source > Exemplars > trace_id -> Tempo.
