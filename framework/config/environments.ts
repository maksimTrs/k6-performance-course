// Where each application lives, per environment.
// ONE place. Tests never contain a URL; they ask this file.
//
// Pick the environment with:   k6 run -e ENV=docker tests/smoke.test.ts
// Override one URL ad hoc with: k6 run -e QUICKPIZZA_URL=http://10.0.0.5:3333 ...

export type AppName = 'quickpizza' | 'slowshop';

export interface Environment {
  name: string;
  quickpizza: string;
  slowshop: string;
  /** Seconds a virtual user "reads the page" between steps. 0 in CI smoke runs. */
  thinkTime: { min: number; max: number };
}

const environments: Record<string, Environment> = {
  // Everything on your own machine (the course default).
  local: {
    name: 'local',
    quickpizza: 'http://localhost:3333',
    slowshop: 'http://localhost:8081',
    thinkTime: { min: 0.5, max: 1.5 },
  },
  // k6 running as a container on the same docker network as the apps.
  docker: {
    name: 'docker',
    quickpizza: 'http://quickpizza:3333',
    slowshop: 'http://slowshop:8081',
    thinkTime: { min: 0.5, max: 1.5 },
  },
  // CI: apps are started by the pipeline on localhost; no think time so a smoke run is fast.
  ci: {
    name: 'ci',
    quickpizza: 'http://localhost:3333',
    slowshop: 'http://localhost:8081',
    thinkTime: { min: 0, max: 0 },
  },
};

function pick(): Environment {
  const name = __ENV.ENV || 'local';
  const env = environments[name];
  if (!env) {
    // Fail in the init stage, before a single request is sent.
    throw new Error(`Unknown ENV "${name}". Known: ${Object.keys(environments).join(', ')}`);
  }
  // A URL given on the command line wins over the file.
  return {
    ...env,
    quickpizza: __ENV.QUICKPIZZA_URL || env.quickpizza,
    slowshop: __ENV.SLOWSHOP_URL || env.slowshop,
  };
}

export const env: Environment = pick();

export function baseUrl(app: AppName): string {
  return env[app];
}
