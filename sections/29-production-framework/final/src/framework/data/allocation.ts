// Three ways to hand out test data, as three small functions with honest names.
import { DataExhaustedError } from '../errors.ts';

// ---
// 1. Shared, read-only data (categories, search words): everyone may use the
//    same record. Going round in a circle is fine, and we say so in the name.
export function reusableIndex(n: number, size: number): number {
  if (!Number.isSafeInteger(size) || size < 1) throw new Error('Dataset must not be empty');
  if (!Number.isSafeInteger(n) || n < 0) throw new Error('Invalid index');
  return n % size;
}

// ---
// 2. Exclusive data (a user account with its own cart): one owner each.
//    When the list runs out we STOP, loudly. We never go round again, because
//    two owners of one cart would quietly corrupt each other's orders.
//    offset and length give each scenario or machine its own slice.
export function uniqueIndex(n: number, size: number, offset = 0, length = size - offset): number {
  if (![n, size, offset, length].every(Number.isSafeInteger) || n < 0 || size < 1 || offset < 0 || length < 1 || offset + length > size)
    throw new Error('Invalid allocation arguments');
  if (n >= length) throw new DataExhaustedError();
  return n + offset;
}

// ---
// 3. Generated keys, for things the test creates: run, machine, scenario and
//    iteration together are unique, and tell you exactly where a record came from.
export function businessKey(run: string, shard: string, scenario: string, iteration: number): string {
  return `${run}-${shard}-${scenario}-${iteration}`;
}
