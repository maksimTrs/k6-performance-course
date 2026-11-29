// The framework's own metrics, declared once in the init stage. Each VU adds
// samples; k6 adds them up across all VUs.
import { Counter, Rate, Trend } from 'k6/metrics';

export const metrics = {
  started: new Counter('journey_started'),
  completed: new Counter('journey_completed'),
  failed: new Rate('journey_failed'),
  duration: new Trend('journey_duration', true),
  authAttempts: new Counter('auth_attempts'),
  authFailures: new Counter('auth_failures'),
  harnessErrors: new Counter('harness_errors'),
  dataExhausted: new Counter('data_exhausted'),
};
