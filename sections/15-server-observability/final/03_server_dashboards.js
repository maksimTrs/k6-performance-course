// Server dashboards: JVM, pool, database, Redis
// Run:
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=server-dash-1 03_server_dashboards.js
// Watch, in this order: "SlowShop service", "Database (Postgres)", "Redis",
// "Host and containers". Each one answers a different question about
// the same two minutes.
//
// The script is a normal mixed load. The lesson is on the dashboards:
// follow one request down the stack, one resource at a time.

// --- keep
// Setup that is not typed on camera.
import { sleep } from 'k6';
import { browse, buy } from './lib/shop.js';
import { contextHeaders } from './lib/context.js';

// ---
// Three stages so the graphs have a shape you can recognise from across
// the room: a ramp up, a plateau, a ramp down. Anything on a server
// dashboard that does NOT follow this shape is worth a question.
// Browsers are a closed model (virtual users). Buyers arrive at a fixed
// rate, like real customers who do not wait for each other.
export const options = {
  scenarios: {
    browse: {
      executor: 'ramping-vus',
      exec: 'browseJourney',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 12 },
        { duration: '60s', target: 12 },
        { duration: '20s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },
    buy: {
      executor: 'constant-arrival-rate',
      exec: 'buyJourney',
      rate: 4,
      timeUnit: '1s',
      duration: '110s',
      preAllocatedVUs: 10,
      maxVUs: 30,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{scenario:browse}': ['p(95)<400'],
    'http_req_duration{scenario:buy}': ['p(95)<600'],
  },
};

// ---
// Every request carries the run's test id as baggage (lib/context.js).
// The server copies it onto its spans and log lines, so everything you
// look at on the server side in this lesson can be narrowed to this run.
export function browseJourney() {
  browse(() => contextHeaders().headers);
  sleep(0.5 + Math.random());
}

// ---
// The buyer logs in, adds an item and checks out. This is the journey
// that uses the database connection pool the hardest (three writes) and
// the one to watch on the "Database connection pool" row.
export function buyJourney() {
  buy(() => contextHeaders().headers);
}
