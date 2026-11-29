import { Counter, Rate, Trend } from 'k6/metrics';
// Declare once in init context. JS state is VU-local; k6 aggregates the metric samples.
export const metrics = {
  started:new Counter('journey_started'),
  completed:new Counter('journey_completed'),
  failed:new Rate('journey_failed'),
  duration:new Trend('journey_duration',true),
  authAttempts:new Counter('auth_attempts'),
  authFailures:new Counter('auth_failures'),
  harnessErrors:new Counter('harness_errors'),
  dataExhausted:new Counter('data_exhausted'),
};
