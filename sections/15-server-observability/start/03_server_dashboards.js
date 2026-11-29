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


// ---
// Every request carries the run's test id as baggage (lib/context.js).
// The server copies it onto its spans and log lines, so everything you
// look at on the server side in this lesson can be narrowed to this run.


// ---
// The buyer logs in, adds an item and checks out. This is the journey
// that uses the database connection pool the hardest (three writes) and
// the one to watch on the "Database connection pool" row.
