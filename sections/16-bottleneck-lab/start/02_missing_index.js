// The missing index
// Symptom: "My orders" was instant in the test environment and is slow with real data.
// Round:   bash ../run_lab.sh 02_missing_index.js missing_index
// Evidence trail:
//   1. k6: p95 of "GET /api/orders" goes from a few ms to seconds; "GET /api/orders/:id" was fine
//      until the database ran out of CPU
//   2. Grafana > Host and containers > "CPU cores used, by container": Postgres, not the app
//   3. Grafana > Database (Postgres) > "Sequential scans per second, by table": orders
//   4. psql: EXPLAIN shows "Seq Scan on orders" (bash ../evidence.sh missing_index)
// Fix: CREATE INDEX idx_orders_user_id ON orders (user_id)   (here: switch the fault off).

// --- keep
// Imports and the lab helpers (login of seeded users, the open-model scenario).
import http from 'k6/http';
import { check } from 'k6';
import { BASE, loginUsers, authFor, steady } from './lib/lab.js';

// ---
// Orders belong to a user, so we need logged-in users. Log in ONCE in setup
// and pass the tokens to the VUs. Logging in inside the default function
// would test the login endpoint, not the orders endpoint.


// ---
// 100 iterations per second. An index lookup costs the database well under
// a millisecond. A full scan of every order costs one CPU core for tens of
// milliseconds, so the same load needs several cores, and then a queue forms.

    // ---
    // Dropped iterations are requests k6 wanted to start but could not,
    // because all VUs were still waiting. It is the clearest sign that the
    // server cannot keep up with the arrival rate.


// ---
// Two requests against the SAME table. The list filters on user_id (the
// column that lost its index). The detail request filters on the primary
// key, which always has an index. Comparing the two names in the summary
// tells you it is not "the orders table is slow" but "this lookup is slow".

  // ---
  // Correlation: take a real order id from the list. An invented id would
  // give 404s and measure nothing. Users without orders skip this step.
