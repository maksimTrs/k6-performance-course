// The six load profiles live in profiles.json, as DATA.
// A tester changes a number in JSON; nobody edits test code to change the load.
//
//   k6 run -e PROFILE=load   tests/quickpizza.test.ts
//   k6 run -e PROFILE=stress -e TIME_SCALE=0.1 tests/quickpizza.test.ts   (a 10x shorter rehearsal)

import type { Scenario } from 'k6/options';

export type ProfileName = 'smoke' | 'load' | 'stress' | 'spike' | 'breakpoint' | 'soak';

interface ProfileFile {
  description: string;
  scenario: Scenario;
}

// open() only works in the init stage and reads relative to THIS file,
// so the JSON can sit next to the code that understands it.
const profiles: Record<string, ProfileFile> = JSON.parse(open('./profiles.json'));

export const profileName: ProfileName = (__ENV.PROFILE || 'smoke') as ProfileName;

const UNIT_SECONDS: Record<string, number> = { s: 1, m: 60, h: 3600 };

/** "2m" with scale 0.5 becomes "60s". Only whole-unit strings like 30s, 2m, 4h are used in profiles.json. */
export function scaleDuration(duration: string, scale: number): string {
  const match = /^(\d+)([smh])$/.exec(duration);
  if (!match) {
    throw new Error(`profiles.json: cannot read duration "${duration}" (use 30s, 2m or 4h)`);
  }
  const seconds = Number(match[1]) * UNIT_SECONDS[match[2]] * scale;
  return `${Math.max(1, Math.round(seconds))}s`;
}

// The JSON is plain data, so we walk it as plain data and only then call it a Scenario.
function scaled(scenario: Scenario, scale: number): Scenario {
  if (scale === 1) return scenario;
  const copy = JSON.parse(JSON.stringify(scenario)) as Record<string, unknown>;
  if (typeof copy.duration === 'string') {
    copy.duration = scaleDuration(copy.duration, scale);
  }
  if (Array.isArray(copy.stages)) {
    copy.stages = (copy.stages as { duration: string; target: number }[]).map((stage) => ({
      ...stage,
      duration: scaleDuration(stage.duration, scale),
    }));
  }
  return copy as unknown as Scenario;
}

/** The scenario for the profile chosen with -e PROFILE=..., pointing at the given exec function. */
export function loadProfile(exec = 'default'): Scenario {
  const profile = profiles[profileName];
  if (!profile) {
    throw new Error(`Unknown PROFILE "${profileName}". Known: ${Object.keys(profiles).join(', ')}`);
  }
  const scale = Number(__ENV.TIME_SCALE || '1');
  if (!(scale > 0)) {
    throw new Error(`TIME_SCALE must be a positive number, got "${__ENV.TIME_SCALE}"`);
  }
  return { ...scaled(profile.scenario, scale), exec } as Scenario;
}

export function profileDescription(): string {
  return profiles[profileName].description;
}
