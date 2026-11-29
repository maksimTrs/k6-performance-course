// Shared thresholds and profiles
// Run:   k6 run 03_thresholds_profiles.ts                         (smoke, the default)
// Look:  k6 inspect -e PROFILE=breakpoint 03_thresholds_profiles.ts   (prints the options, sends nothing)
// The full version of this file is framework/config/profiles.ts + thresholds.ts.

// --- keep
// Already in the start file. Not typed on camera.
import type { Options, Scenario, Threshold } from 'k6/options';
import { pizzaSmoke } from '../../../framework/flows/pizza.flow.ts';

type Thresholds = Record<string, Threshold[]>;
type ProfileName = 'smoke' | 'load' | 'stress' | 'spike' | 'breakpoint' | 'soak';

// ---
// The six load profiles are DATA, so they live in a JSON file, not in code.
// open() reads a file in the init stage. The path is relative to this file.
// Each entry in the JSON is a k6 scenario: an executor and its numbers.
// Open framework/config/profiles.json next to this file while you type.
const profiles: Record<string, { description: string; scenario: Scenario }> = JSON.parse(
  open('../../../framework/config/profiles.json'),
);

// ---
// Which profile? An environment variable decides, with a SAFE default.
// The default is smoke on purpose: if somebody forgets -e PROFILE,
// the worst that happens is a 30 second test with two users.
// A wrong name must stop the run here, in the init stage, with a clear
// message. Without this check a typo gives "undefined" and a confusing error later.
const name = (__ENV.PROFILE || 'smoke') as ProfileName;
const profile = profiles[name];
if (!profile) {
  throw new Error(`Unknown PROFILE "${name}". Known: ${Object.keys(profiles).join(', ')}`);
}

// ---
// Thresholds are shared the same way. First the BASE gate, the service
// level every test must meet. These numbers come from the SLO, not from
// the last test run.
const base: Thresholds = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<500', 'p(99)<1500'],
  checks: ['rate>0.99'],
};

// ---
// Then only the DIFFERENCE per profile. A smoke test allows no failure at all.
// A stress test accepts slower answers. A breakpoint test uses the
// threshold as its stop button: abortOnFail ends the run when the limit is crossed.
// Profiles that need nothing special are simply not listed.
const perProfile: Partial<Record<ProfileName, Thresholds>> = {
  smoke: { http_req_failed: ['rate==0'], checks: ['rate==1'] },
  stress: { http_req_duration: ['p(95)<1000', 'p(99)<3000'] },
  spike: { http_req_failed: ['rate<0.05'], http_req_duration: ['p(95)<2000'] },
  breakpoint: {
    http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '10s' }],
    http_req_duration: [{ threshold: 'p(95)<2000', abortOnFail: true, delayAbortEval: '10s' }],
  },
};

// ---
// Put the pieces together. The spread operator merges per METRIC:
// a profile that names http_req_duration replaces the base list for that
// metric and leaves the others alone.
// The tags put the profile name on every sample, so in Grafana you can
// tell a smoke run from a load run of the same test.
export const options: Options = {
  scenarios: { [name]: profile.scenario },
  thresholds: { ...base, ...perProfile[name] },
  tags: { profile: name },
};

// --- keep
// Already in the start file. Not typed on camera.
export function setup(): void {
  console.info(`profile "${name}": ${profile.description}`);
}

export default function (): void {
  pizzaSmoke();
}
