// Shared pass/fail rules. A test that needs something special adds to these;
// it does not copy them. One edit here changes the gate for every test.

import type { Threshold } from 'k6/options';
import type { ProfileName } from './profiles.ts';

type Thresholds = Record<string, Threshold[]>;

/** The service-level gate every profile starts from. */
export const baseThresholds: Thresholds = {
  // Fewer than 1 request in 100 may fail.
  http_req_failed: ['rate<0.01'],
  // 95 of 100 requests answer within 500 ms, 99 of 100 within 1.5 s.
  http_req_duration: ['p(95)<500', 'p(99)<1500'],
  // Checks are the "was the answer RIGHT" gate. A fast wrong answer must fail the run.
  checks: ['rate>0.99'],
};

/** What changes per profile. Only the difference from the base is written down. */
const perProfile: Record<ProfileName, Thresholds> = {
  // Smoke: nothing at all may fail with two users.
  smoke: { http_req_failed: ['rate==0'], checks: ['rate==1'] },
  load: {},
  // Above normal load we accept slower answers, but still correct ones.
  stress: { http_req_duration: ['p(95)<1000', 'p(99)<3000'] },
  spike: { http_req_failed: ['rate<0.05'], http_req_duration: ['p(95)<2000'] },
  // Breakpoint: the threshold is the STOP button. delayAbortEval lets the first samples settle.
  breakpoint: {
    http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '10s' }],
    http_req_duration: [{ threshold: 'p(95)<2000', abortOnFail: true, delayAbortEval: '10s' }],
    checks: ['rate>0.90'],
  },
  soak: {},
};

/**
 * base + profile override + anything the test passes in.
 * Later layers replace the whole list for a metric; they do not append to it.
 */
export function thresholdsFor(profile: ProfileName, extra: Thresholds = {}): Thresholds {
  return { ...baseThresholds, ...perProfile[profile], ...extra };
}
