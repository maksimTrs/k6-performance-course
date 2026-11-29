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
  db.exec(SCHEMA);
  const have = db.query('SELECT count(*) AS n FROM orders')[0].n;
  const started = Date.now();
  if (Number(have) !== ORDERS) {
    // ---
    // Seed INSIDE the database with generate_series: one statement builds every row.
    // The slow way is a loop of single INSERTs from the script: a network round trip
    // per row, minutes instead of seconds. Shape matters too: power(random(), 2)
    // gives a few customers many orders and most customers few, like real shops.
    db.exec('TRUNCATE orders, customers');
    db.exec(`
      INSERT INTO customers
      SELECT g, 'customer' || g || '@example.test',
             (ARRAY['Lisbon','Austin','Pune','Osaka','Lagos'])[1 + g % 5],
             now() - (g % 730) * interval '1 day'
      FROM generate_series(1, ${CUSTOMERS}) g`);
    db.exec(`
      INSERT INTO orders
      SELECT g, 1 + floor(power(random(), 2) * ${CUSTOMERS})::int,
             (ARRAY['paid','paid','paid','shipped','shipped','cancelled'])[1 + g % 6],
             500 + (g * 37) % 9500,
             now() - (random() * 365) * interval '1 day'
      FROM generate_series(1, ${ORDERS}) g`);
  }

  // ---
  // The index is a switch, so we can see what volume does with and without it.
  // ANALYZE refreshes the planner's statistics. Skip it after a big load and
  // Postgres plans queries for the table it remembers, which was empty.
  db.exec('DROP INDEX IF EXISTS idx_orders_customer');
  if (__ENV.INDEX === 'on') db.exec('CREATE INDEX idx_orders_customer ON orders (customer_id)');
  db.exec('ANALYZE customers; ANALYZE orders;');
  console.log(
    `seed ready: ${CUSTOMERS} customers, ${ORDERS} orders, index=${__ENV.INDEX === 'on'}, took ${Date.now() - started} ms`,
  );
}

export default function () {
  // ---
  // The test itself: "show my last 10 orders", for a random customer each time.
  // Parameters go in as $1, never glued into the SQL string.
  const customerId = randomIntBetween(1, CUSTOMERS);
  const started = Date.now();
  const rows = db.query(
    'SELECT id, status, total_cents FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 10',
    customerId,
  );
  queryTime.add(Date.now() - started);
  check(rows, { 'query returned at most 10 rows': (r) => r.length <= 10 });
  sleep(0.1);
}

// ---
// Close the connections. We leave the data in place on purpose: seeding is expensive
// and the next run finds the right size and skips it. Reset with ../helpers/pg-stop.sh.
// Warning for real projects: never point a seeding script at a shared or production
// database. This one has TRUNCATE in it.
export function teardown() {
  db.close();
}
