export type Workload = 'smoke' | 'load' | 'stress' | 'spike' | 'soak';
export interface SuiteDefinition {
  name: string;
  journeys: ReadonlyArray<{name:string; exec:string; weight:number}>;
  endpoints: ReadonlyArray<string>;
}
export type Phase = 'warmup' | 'measure';
export interface TargetConfig {
  name: string; baseUrl: string; tokenUrl: string; allowedOrigins: string[];
  production: boolean; timeoutMs: number; clientId: string; authMode: 'oauth2' | 'static' | 'none';
  maxRate: number; maxVUs: number;
}
export interface RunConfig extends TargetConfig {
  workload: Workload; runId: string; shardId: string; rate: number; vus: number;
  clientSecret: string; staticToken: string; resultDir: string;
}
export interface Slo {
  httpFailureRate: number; journeyFailureRate: number; journeyP95Ms: number;
  journeyP99Ms: number; endpointP95Ms: number; endpointP99Ms: number; minimumSamples: number;
}
