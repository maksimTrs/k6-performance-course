// Three kinds of failure the framework counts separately, so a report can say
// WHY a journey failed: the app broke its promise, the login failed, or the
// test ran out of data. Anything else is a bug in the test itself.
export class ContractError extends Error {
  constructor(public readonly code: string) { super(code); this.name = 'ContractError'; }
}
export class AuthError extends Error {
  constructor() { super('Login failed'); this.name = 'AuthError'; }
}
export class DataExhaustedError extends Error {
  constructor() { super('Exclusive test data ran out'); this.name = 'DataExhaustedError'; }
}
