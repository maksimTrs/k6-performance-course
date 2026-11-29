// Environment variables and per-environment config
// Run 1: k6 run 01_env_vars_config.js                         (defaults: local)
// Run 2: k6 run -e TARGET_ENV=ci 01_env_vars_config.js         (another environment)
// Run 3: ./run-env.sh ci 01_env_vars_config.js                 (values from env/ci.env)
// Run 4: k6 run -e TARGET_ENV=ci -e VUS=1 01_env_vars_config.js (one value overridden)
// Run 5: k6 run -e TARGET_ENV=prod 01_env_vars_config.js       (unknown: stops with a clear error)

// --- keep
// Imports.
import http from 'k6/http';
import { check, sleep } from 'k6';

// ---
// __ENV holds every environment variable k6 can see: the ones from your shell and the
// ones passed with -e NAME=value. Everything in it is a STRING, even numbers.
// Always give a default, so the script still runs with no flags at all.
const TARGET_ENV = __ENV.TARGET_ENV || 'local';

// ---
// One small JSON file per environment holds what differs between them: URL, load, limits.
// open() reads it in the init context. If the name is wrong, stop NOW with a message
// that says what is allowed. Silently falling back to some default environment is how
// people load-test the wrong system.
const KNOWN = ['local', 'ci', 'staging'];
if (!KNOWN.includes(TARGET_ENV)) {
  throw new Error(`TARGET_ENV="${TARGET_ENV}" is not one of: ${KNOWN.join(', ')}`);
}
const config = JSON.parse(open(`./config/${TARGET_ENV}.json`));

// ---
// Single values can still be overridden from the command line or the .env file.
// Order: the -e flag or shell variable wins, then the config file.
// Number() matters: "5" from the environment is text, and vus must be a number.
const BASE_URL = __ENV.BASE_URL || config.baseUrl;
const VUS = Number(__ENV.VUS || config.vus);
const DURATION = __ENV.DURATION || config.duration;

// ---
// The options are built from the config. The same script is now a 2-user local
// check or a 20-user staging test, and the threshold moves with the environment.
export const options = {
  vus: VUS,
  duration: DURATION,
  thresholds: {
    http_req_duration: [`p(95)<${config.p95Ms}`],
    http_req_failed: ['rate<0.01'],
  },
  // ---
  // Tag every metric with the environment, so results from different places never mix.
  tags: { environment: config.name },
};

// ---
// Print what the run resolved to, once, before the load starts. When someone asks
// "which environment was that run against?" the answer is at the top of the log.
export function setup() {
  console.log(
    `environment=${config.name} baseUrl=${BASE_URL} vus=${VUS} duration=${DURATION} p95<${config.p95Ms}ms`,
  );
}

export default function () {
  const res = http.get(`${BASE_URL}/api/json?env=${config.name}`);
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(config.thinkTimeSeconds);
}
