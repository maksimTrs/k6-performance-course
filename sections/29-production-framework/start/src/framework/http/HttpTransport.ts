// The phone line. Every request in every suite goes through this one small
// shape. A service only knows "send a request, get a response back".
// In a k6 run the real line is K6HttpTransport; in a unit test it is a fake.

// ---
// What a request carries: the method, the address, a STATIC endpoint name for
// the metrics (never the raw URL with ids in it), the status we expect, and the
// kind of traffic (business api, login, or control).


// ---
// The whole contract is one method. Anything that has it is a phone line.


// --- keep
// Reading a response body safely: bad JSON becomes null, never an exception.
export function parseJson(body: string): unknown {
  try { return JSON.parse(body); } catch { return null; }
}
export function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
