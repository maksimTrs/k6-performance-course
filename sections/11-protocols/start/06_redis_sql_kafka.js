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


// ---
// Redis. The client is PROMISE based: every command returns at once and
// finishes later. So the function is async and every call needs await.
// Forget one await and the check runs before the answer exists.
// The key holds the VU number so virtual users do not overwrite each other,
// and it has an expiry (60 s) so the test cleans up after itself.


// ---
// SQL. This API is synchronous: db.query() returns the rows.
// ALWAYS pass values as parameters ($1), never glue them into the text.
// Glued values make every statement unique, so the database cannot reuse
// its query plan, and you would be measuring the parser instead of the query.
// Two queries with a tag each: one uses the primary key, one filters on a
// column that has NO index. Compare the two lines in the summary.


// ---
// teardown runs once at the end. Close the pool here, not in the test function:
// closing and reopening per iteration would measure connection setup.
// We also remove our counter so the next run starts clean.
