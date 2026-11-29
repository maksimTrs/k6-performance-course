// A data file loaded once and shared by every VU of this k6 process.
import { SharedArray } from 'k6/data';
import { jsonRecords } from './parsers.ts';
import { reusableIndex, uniqueIndex } from './allocation.ts';

export class SharedDataset<T> {
  private readonly records: ReadonlyArray<T>;

  constructor(
    name: string, path: string, validate: (value: unknown) => value is T,
    parse: (text: string) => unknown[] = jsonRecords,
  ) {
    // ---
    // SharedArray runs this function ONCE and keeps one read-only copy in memory
    // for all VUs. Reading an element gives you a copy of it: changing that copy
    // changes nothing for anyone else. Bad data stops the run before any load.


  // ---
  // The two ways to read it, named for what they promise.
