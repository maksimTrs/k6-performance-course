// Environment config in one place
// Run:   k6 run 04_environment_config.ts                               (ENV=local)
//        k6 run -e ENV=ci 04_environment_config.ts
//        k6 run -e QUICKPIZZA_URL=http://127.0.0.1:3333 04_environment_config.ts
//        k6 run -e ENV=prod 04_environment_config.ts                   (fails at once, on purpose)
// The full version of this file is framework/config/environments.ts.

// --- keep
// Already in the start file. Not typed on camera.
import http from 'k6/http';
import { check } from 'k6';

// ---
// First say what an environment IS, as a type. Every environment must
// have every field. Add a field here and TypeScript shows each
// environment that is still missing it.
interface Environment {
  name: string;
  quickpizza: string;
  slowshop: string;
  thinkTime: { min: number; max: number };
}

// ---
// Then ONE table with all environments. This is the only place in the
// project that contains a host name. A test never has a URL in it.
// Note what is NOT here: passwords and tokens. This file is in git.
// Secrets come from a secret source at run time, never from this file.
const environments: Record<string, Environment> = {
  local: {
    name: 'local',
    quickpizza: 'http://localhost:3333',
    slowshop: 'http://localhost:8081',
    thinkTime: { min: 0.5, max: 1.5 },
  },
  docker: {
    name: 'docker',
    quickpizza: 'http://quickpizza:3333',
    slowshop: 'http://slowshop:8081',
    thinkTime: { min: 0.5, max: 1.5 },
  },
  ci: {
    name: 'ci',
    quickpizza: 'http://localhost:3333',
    slowshop: 'http://localhost:8081',
    thinkTime: { min: 0, max: 0 },
  },
};

// ---
// Pick one with -e ENV=name. With k6 run, __ENV holds what was passed
// with -e and the variables of your shell.
// An unknown name stops the run in the init stage. The dangerous version
// of this code is "unknown name falls back to some default": one typo and
// your load test runs against an environment you did not mean.
const chosen = environments[__ENV.ENV || 'local'];
if (!chosen) {
  throw new Error(`Unknown ENV "${__ENV.ENV}". Known: ${Object.keys(environments).join(', ')}`);
}

// ---
// A single value can still be overridden from the command line, for the
// day the app runs on another port. Command line wins over the file.
// Object.freeze makes the top level read-only: no code can swap a URL
// for the code that runs after it.
export const env: Environment = Object.freeze({
  ...chosen,
  quickpizza: __ENV.QUICKPIZZA_URL || chosen.quickpizza,
  slowshop: __ENV.SLOWSHOP_URL || chosen.slowshop,
});

// --- keep
// Already in the start file. Not typed on camera.
export const options = { vus: 1, iterations: 1, thresholds: { checks: ['rate==1'] } };

// ---
// The test asks the config where to go. Print the environment once, in setup:
// when a run fails at 3 am, the first question is "what did it point at?"
export function setup(): void {
  console.info(`environment "${env.name}" -> quickpizza at ${env.quickpizza}`);
}

export default function (): void {
  const res = http.get(`${env.quickpizza}/ready`);
  check(res, { 'quickpizza is ready': (r) => r.status === 200 });
}
