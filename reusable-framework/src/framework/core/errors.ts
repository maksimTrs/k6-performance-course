export class ContractError extends Error {
  constructor(public readonly code: string) { super(code); this.name = 'ContractError'; }
}
export class AuthError extends Error {
  constructor() { super('Token acquisition failed'); this.name = 'AuthError'; }
}
export class DataExhaustedError extends Error {
  constructor() { super('Unique dataset exhausted'); this.name = 'DataExhaustedError'; }
}
