import { jsonRecords } from './parsers.ts';
import { SharedArray } from 'k6/data';
import { reusableIndex, uniqueIndex } from './allocation.ts';
export class SharedDataset<T> {
  private readonly records: ReadonlyArray<T>;
  constructor(name: string, path: string, validate: (value: unknown) => value is T, parse: (text: string) => unknown[] = jsonRecords) {
    this.records = new SharedArray<T>(name, () => {
      const data: unknown = parse(open(path));
      if (!Array.isArray(data) || !data.length || !data.every(validate)) throw new Error(`Invalid dataset: ${name}`);
      return data as T[];
    });
  }
  reusable(iteration: number): T { return this.records[reusableIndex(iteration,this.records.length)]!; }
  unique(iteration: number, offset = 0, length = this.records.length - offset): T {
    return this.records[uniqueIndex(iteration,this.records.length,offset,length)]!;
  }
}
