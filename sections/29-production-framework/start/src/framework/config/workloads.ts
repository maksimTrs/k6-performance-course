// Turns "70 percent browse, 30 percent checkout at ten journeys a second" into
// k6 scenarios. Every profile, smoke to soak, is built here, in one place.
import type { Options, Scenario } from 'k6/options';
import type { RunConfig, SuiteDefinition } from './types.ts';

export function createWorkload(c: RunConfig, suite: SuiteDefinition): NonNullable<Options['scenarios']> {
  // ---
  // The mix must make sense: weights add up to one, names are unique, and the
  // VU budget of the environment is respected.

    // ---
    // Split the total rate. Each journey gets its share rounded down; the last
    // one gets whatever is left, so the shares always add up to RATE exactly.


    // ---
    // Smoke: does the wiring work? One VU walks each journey four times.


    // ---
    // Every other profile starts with a separate warm-up: ten seconds rising to
    // the journey's rate, tagged phase "warmup", so cold-start times never mix
    // with the measurement. Measurement starts at fifteen seconds.


    // ---
    // Load and soak: a steady arrival rate (thirty seconds, or two hours).
    // Stress climbs to three times the rate; spike jumps to five times, then drops.
