import { DataExhaustedError } from '../core/errors.ts';
export function reusableIndex(iteration: number, size: number): number {
  if (!Number.isSafeInteger(size) || size < 1) throw new Error('Dataset must not be empty');
  if (!Number.isSafeInteger(iteration) || iteration < 0) throw new Error('Invalid iteration index');
  return iteration % size; // Explicit reuse, never advertised as exclusive allocation.
}
export function uniqueIndex(iteration: number, size: number, offset = 0, length = size - offset): number {
  if (![iteration,size,offset,length].every(Number.isSafeInteger) || iteration < 0 || size < 1 || offset < 0 || length < 1 || offset + length > size)
    throw new Error('Invalid allocation arguments');
  const index = iteration + offset;
  if (iteration >= length || index >= size) throw new DataExhaustedError();
  return index;
}
export function businessKey(run: string, shard: string, scenario: string, iteration: number): string {
  return `${run}-${shard}-${scenario}-${iteration}`;
}
