// Redis and SQL through extensions
// Targets: local Redis (18220) and Postgres (18221) from servers/docker-compose.yml
// Run:     k6 run 06_redis_sql_kafka.js           (standard k6; it fetches the extensions itself)
// Kafka:   see 06_kafka.js - Kafka is NOT in the automatic registry and needs a custom binary.

// --- keep
// Already in the start file. Not typed on camera.
import { check } from 'k6';
import { Trend } from 'k6/metrics';
// ---
// k6 core speaks HTTP, gRPC and WebSockets. Everything else is an EXTENSION:
// Go code compiled into the k6 binary, imported under k6/x/...
// These three are official extensions. You do not build anything:
// k6 sees the imports, downloads a k6 binary that contains them, and runs that.
// The SQL extension is split in two: the module, and one driver per database.
import redis from 'k6/x/redis';
import sql from 'k6/x/sql';
import postgres from 'k6/x/sql/driver/postgres';

// --- keep
// Already in the start file. Not typed on camera.
const REDIS_URL = __ENV.REDIS_URL || 'redis://localhost:18220';
const PG_URL = __ENV.PG_URL || 'postgres://lab:lab@localhost:18221/lab?sslmode=disable';

// ---
// Why test a database directly at all? Two honest reasons.
// 1. To find out if the DATABASE is the limit, without the application in the way.
// 2. To prepare or verify test data much faster than through the API.
// It is not a replacement for testing through the API: real users never
// send SQL. Each client is created once per virtual user, in the init stage.
const redisClient = new redis.Client(REDIS_URL);
const db = sql.open(postgres, PG_URL);

// There is no "http_req_duration" for Redis or SQL. These extensions emit
// no timing metric, so we time each operation ourselves.
const redisTime = new Trend('redis_op_time', true);
const sqlTime = new Trend('sql_query_time', true);

export const options = {
  scenarios: {
    // A fixed arrival rate: 20 operations per second each. With no rate and no sleep,
    // five virtual users would send as fast as the database answers, which is a stress test.
    cache: {
      executor: 'constant-arrival-rate',
      rate: 20,
      timeUnit: '1s',
      duration: '10s',
      preAllocatedVUs: 5,
      exec: 'cache',
    },
    queries: {
      executor: 'constant-arrival-rate',
      rate: 20,
      timeUnit: '1s',
      duration: '10s',
      preAllocatedVUs: 5,
      exec: 'queries',
    },
  },
  thresholds: {
    redis_op_time: ['p(95)<20'],
    'sql_query_time{query:by_id}': ['p(95)<20'],
    'sql_query_time{query:by_customer}': ['p(95)<100'],
    checks: ['rate==1'],
  },
};

// ---
// Redis. The client is PROMISE based: every command returns at once and
// finishes later. So the function is async and every call needs await.
// Forget one await and the check runs before the answer exists.
// The key holds the VU number so virtual users do not overwrite each other,
// and it has an expiry (60 s) so the test cleans up after itself.
export async function cache() {
  const key = `k6:session:${__VU}`;
  const started = Date.now();
  await redisClient.set(key, JSON.stringify({ cart: [__ITER] }), 60);
  const value = await redisClient.get(key);
  redisTime.add(Date.now() - started);

  const hits = await redisClient.incr('k6:hits');
  check(value, { 'redis: read back what we wrote': (v) => JSON.parse(v).cart[0] === __ITER });
  check(hits, { 'redis: counter went up': (n) => n > 0 });
}

// ---
// SQL. This API is synchronous: db.query() returns the rows.
// ALWAYS pass values as parameters ($1), never glue them into the text.
// Glued values make every statement unique, so the database cannot reuse
// its query plan, and you would be measuring the parser instead of the query.
// Two queries with a tag each: one uses the primary key, one filters on a
// column that has NO index. Compare the two lines in the summary.
export function queries() {
  let started = Date.now();
  const byId = db.query('SELECT id, name, price FROM pizzas WHERE id = $1', 1 + (__ITER % 200));
  sqlTime.add(Date.now() - started, { query: 'by_id' });

  started = Date.now();
  const byCustomer = db.query(
    'SELECT count(*) AS orders FROM orders WHERE customer = $1',
    `seed-customer-${__ITER % 500}`,
  );
  sqlTime.add(Date.now() - started, { query: 'by_customer' });

  check(byId, { 'sql: one pizza by id': (rows) => rows.length === 1 });
  check(byCustomer, { 'sql: customer has orders': (rows) => Number(rows[0].orders) > 0 });
}

// ---
// teardown runs once at the end. Close the pool here, not in the test function:
// closing and reopening per iteration would measure connection setup.
// We also remove our counter so the next run starts clean.
export async function teardown() {
  await redisClient.del('k6:hits');
  db.close();
}
