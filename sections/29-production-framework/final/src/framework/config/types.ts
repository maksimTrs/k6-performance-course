// The blueprint, written as types.
// Every other file in the framework agrees on these shapes. They contain no
// application names: the framework never knows what a "cart" or a "pizza" is.

// ---
// The five test profiles we support. A profile name that is not in this list
// cannot be chosen anywhere in the code.
export type Workload = 'smoke' | 'load' | 'stress' | 'spike' | 'soak';
export type Phase = 'warmup' | 'measure';

// ---
// What an application suite tells the framework about itself:
// its customer journeys, how often each one happens, and the endpoints it calls.
// The framework turns this into scenarios and gates. The suite owns the meaning.
export interface SuiteDefinition {
  name: string;
  journeys: ReadonlyArray<{ name: string; exec: string; weight: number }>;
  endpoints: ReadonlyArray<string>;
}

// ---
// One environment file (config/environments/<name>.json): where each app lives,
// which hosts we are allowed to hit, and the budgets we must stay under.
export interface TargetConfig {
  name: string;
  production: boolean;
  apps: Record<string, string>;
  allowedOrigins: string[];
  timeoutMs: number;
  maxRate: number;
  maxVUs: number;
}

// ---
// The checked settings for ONE run: the environment plus everything chosen at
// start-up (profile, rate, run id). Built once, frozen, then only read.
export interface RunConfig {
  target: string;
  production: boolean;
  app: string;
  baseUrl: string;
  timeoutMs: number;
  maxRate: number;
  maxVUs: number;
  workload: Workload;
  rate: number;
  vus: number;
  runId: string;
  shardId: string;
  resultDir: string;
}

// ---
// The application's promises (service level objectives) and the evidence floor.
export interface Slo {
  httpFailureRate: number;
  journeyFailureRate: number;
  journeyP95Ms: number;
  journeyP99Ms: number;
  endpointP95Ms: number;
  endpointP99Ms: number;
  minimumSamples: number;
}
