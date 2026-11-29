// Where the login badge comes from. Every way of logging in has the same two
// methods, so the badge clip works with all of them.
export interface TokenProvider {
  authorization(): string;
  invalidate(): void;
}

// A fixed token (for example, one handed to the test by the pipeline).
export class StaticTokenProvider implements TokenProvider {
  constructor(private readonly value: string) {}
  authorization(): string { return this.value; }
  invalidate(): void {}
}

// No badge at all, for public endpoints.
export class NoAuthProvider extends StaticTokenProvider {
  constructor() { super(''); }
}
