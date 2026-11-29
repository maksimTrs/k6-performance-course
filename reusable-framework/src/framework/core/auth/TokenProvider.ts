export interface TokenProvider { token(): string; invalidate(): void }
export class StaticTokenProvider implements TokenProvider {
  constructor(private readonly value: string) {}
  token(): string { return this.value; }
  invalidate(): void {}
}
export class NoAuthProvider extends StaticTokenProvider { constructor() { super(''); } }
