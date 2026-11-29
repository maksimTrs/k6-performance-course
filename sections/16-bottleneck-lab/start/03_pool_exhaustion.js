// Connection pool exhaustion
// Symptom: a FAST endpoint becomes slow or answers 503, while the database is nearly idle.
// Round:   bash ../run_lab.sh 03_pool_exhaustion.js small_pool
// Evidence trail:
//   1. k6: "GET /api/products" (cheap) gets slow; errors are 503, not 500
//   2. Grafana > SlowShop service > "Database connection pool (HikariCP)":
//      active = max, pending > 0, "Connection timeouts per second" > 0
//   3. actuator: hikaricp_connections_pending, hikaricp_connections_timeout_total
//   4. app log: "Connection is not available, request timed out after 3000ms"
// Fix: a pool sized for the workload (here 20 instead of 3) AND shorter slow queries.

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import { BASE, rnd, steady } from './lib/lab.js';

// ---
// Two scenarios, because the lesson is about one endpoint hurting another.
// "reports" is a slow query that holds a database connection for about a
// third of a second. "products" is cheap. They share one connection pool.

  // ---
  // The promise is about the cheap endpoint only. Reports may be slow.
  // Tag-filtered thresholds keep the slow report from hiding the result.


// ---
// fresh=true skips the cache: every report runs the heavy query and holds a
// database connection while it runs, like a nightly job asking for new numbers.


// ---
// The victim. When the pool is empty this request waits up to 3 seconds for
// a connection and then fails with 503. We record which status we got,
// because "503 after 3 s" is the fingerprint of a pool timeout.
