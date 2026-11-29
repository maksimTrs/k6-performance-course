// Test data, loaded ONCE and shared by every VU.
// SharedArray keeps one copy in memory; a plain JSON.parse at the top of a file would be copied per VU.

import { SharedArray } from 'k6/data';
import exec from 'k6/execution';
import type { Credentials, Restrictions } from '../types/quickpizza.ts';
import type { Login } from '../types/slowshop.ts';

export const restrictions = new SharedArray<Restrictions>('restrictions', () =>
  JSON.parse(open('./restrictions.json')),
);

export function randomRestrictions(): Restrictions {
  return restrictions[Math.floor(Math.random() * restrictions.length)];
}

/** A QuickPizza user nobody else has: unique per VU and per iteration, and per run via the timestamp. */
export function newPizzaUser(): Credentials {
  const { idInTest } = exec.vu;
  const { iterationInTest } = exec.scenario;
  return {
    username: `k6_${Date.now().toString(36)}_${idInTest}_${iterationInTest}`,
    password: 'Passw0rd!',
  };
}

// SlowShop is seeded with user1@example.test ... user50000@example.test, all with the same password.
const SEEDED_SHOP_USERS = Number(__ENV.SHOP_USERS || '50000');

/** One seeded shop user per VU, so two VUs never fight over the same cart. */
export function shopUserForVu(): Login {
  const n = ((exec.vu.idInTest - 1) % SEEDED_SHOP_USERS) + 1;
  return { email: `user${n}@example.test`, password: 'Passw0rd!' };
}

const SEEDED_PRODUCTS = Number(__ENV.SHOP_PRODUCTS || '10000');

export function randomProductId(): number {
  return 1 + Math.floor(Math.random() * SEEDED_PRODUCTS);
}
