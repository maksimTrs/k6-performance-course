// Remote modules have no type information: TypeScript cannot download a URL.
// This file tells the editor what the two jslib functions we use look like.
// k6 itself ignores this file; it only helps the editor and `tsc`.
declare module 'https://jslib.k6.io/k6-utils/1.4.0/index.js' {
  export function randomIntBetween(min: number, max: number): number;
  export function randomItem<T>(items: T[]): T;
  export function randomString(length: number, charset?: string): string;
  export function uuidv4(secure?: boolean): string;
}
