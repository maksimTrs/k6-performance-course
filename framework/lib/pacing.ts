// Think time, from the environment config. Flows call think(); they never hard-code sleep(1).

import { sleep } from 'k6';
import { env } from '../config/environments.ts';

/** Sleeps a random time inside the environment's think-time range. Does nothing when the range is 0. */
export function think(): void {
  const { min, max } = env.thinkTime;
  if (max <= 0) return;
  sleep(min + Math.random() * (max - min));
}
