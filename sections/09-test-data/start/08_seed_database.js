// Seeding a database with xk6-sql and generate_series
// Needs a throwaway Postgres:  ../helpers/pg-start.sh     (port 18132, NOT the SlowShop database)
// Run 1 (tiny data):   k6 run -e CUSTOMERS=1000   08_seed_database.js
// Run 2 (real volume): k6 run -e CUSTOMERS=100000 08_seed_database.js
// Run 3 (with index):  k6 run -e CUSTOMERS=100000 -e INDEX=on 08_seed_database.js
// k6 fetches the SQL extension by itself the first time (automatic extension resolution).

// ---
// k6 can talk to a database through the xk6-sql extension. You import it like a
// module, plus one driver. k6 v2 sees the k6/x/ imports and downloads a k6 binary
// that contains them. No manual build.
import sql from 'k6/x/sql';
import driver from 'k6/x/sql/driver/postgres';

// --- keep
// Other imports, settings, and a custom metric for the query time.
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';
import { randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.6.0/index.js';

const DB_URL = __ENV.DB_URL || 'postgres://postgres:seed@localhost:18132/shop?sslmode=disable';
const CUSTOMERS = Number(__ENV.CUSTOMERS || 1000);
const ORDERS = CUSTOMERS * 20;
const queryTime = new Trend('order_lookup_ms', false);

export const options = { vus: 5, duration: '10s', setupTimeout: '5m' };

// --- keep
// One connection pool per VU, opened in the init context.
const db = sql.open(driver, DB_URL);

// --- keep
// The schema: customers, and orders that point at them. No index on customer_id.
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS customers (
    id integer PRIMARY KEY, email text NOT NULL, city text NOT NULL, created_at timestamptz NOT NULL);
  CREATE TABLE IF NOT EXISTS orders (
    id bigint PRIMARY KEY, customer_id integer NOT NULL, status text NOT NULL,
    total_cents integer NOT NULL, created_at timestamptz NOT NULL);`;

export function setup() {
  // ---
  // Why seed at all? A query on 20,000 rows and the same query on 2,000,000 rows are
  // different tests. Empty test databases are the reason "it was fast in test".
  // Make seeding idempotent: look at what is there and only reseed when the size is wrong.

    // ---
    // Seed INSIDE the database with generate_series: one statement builds every row.
    // The slow way is a loop of single INSERTs from the script: a network round trip
    // per row, minutes instead of seconds. Shape matters too: power(random(), 2)
    // gives a few customers many orders and most customers few, like real shops.


  // ---
  // The index is a switch, so we can see what volume does with and without it.
  // ANALYZE refreshes the planner's statistics. Skip it after a big load and
  // Postgres plans queries for the table it remembers, which was empty.

  // ---
  // The test itself: "show my last 10 orders", for a random customer each time.
  // Parameters go in as $1, never glued into the SQL string.


// ---
// Close the connections. We leave the data in place on purpose: seeding is expensive
// and the next run finds the right size and skips it. Reset with ../helpers/pg-stop.sh.
// Warning for real projects: never point a seeding script at a shared or production
// database. This one has TRUNCATE in it.
