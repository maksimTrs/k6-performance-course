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


// ---
// One small JSON file per environment holds what differs between them: URL, load, limits.
// open() reads it in the init context. If the name is wrong, stop NOW with a message
// that says what is allowed. Silently falling back to some default environment is how
// people load-test the wrong system.


// ---
// Single values can still be overridden from the command line or the .env file.
// Order: the -e flag or shell variable wins, then the config file.
// Number() matters: "5" from the environment is text, and vus must be a number.


// ---
// The options are built from the config. The same script is now a 2-user local
// check or a 20-user staging test, and the threshold moves with the environment.

  // ---
  // Tag every metric with the environment, so results from different places never mix.


// ---
// Print what the run resolved to, once, before the load starts. When someone asks
// "which environment was that run against?" the answer is at the top of the log.
