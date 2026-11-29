// Logs in as a user and keeps the token for this virtual user.
// k6 gives every virtual user its own copy of this object, so each VU logs in
// once with its own account and reuses the token for all its later journeys.
import type { TokenProvider } from './TokenProvider.ts';
import { type HttpTransport, isObject, parseJson } from '../http/HttpTransport.ts';
import { AuthError } from '../errors.ts';

// --- keep
// How to log in to one application: where, with what body, which field of the
// reply holds the token, and the word in front of it ("Bearer", "Token").
export interface LoginConfig {
  url: string;
  body: () => string;
  tokenField: string;
  scheme: string;
}

export class LoginTokenProvider implements TokenProvider {
  private cached = '';
  private retryAfter = 0;

  constructor(
    private readonly transport: HttpTransport,
    private readonly login: LoginConfig,
    private readonly observe: (failed: boolean) => void,
    private readonly clock: () => number = Date.now,
  ) {}

  authorization(): string {
    // ---
    // Already have a badge? Use it. Most journeys stop right here: no login request.
    if (this.cached) return this.cached;
    // ---
    // A login just failed: wait a second before trying again, so a broken
    // login page is not hammered by every journey of every VU.
    const now = this.clock();
    if (now < this.retryAfter) throw new AuthError();
    // ---
    // Log in. The request is marked kind "auth", so login traffic is counted
    // apart from the business traffic we are measuring.
    const res = this.transport.send({
      method: 'POST', url: this.login.url, endpoint: 'login', kind: 'auth',
      expectedStatus: 200, body: this.login.body(),
    });
    const json = parseJson(res.body);
    const token = isObject(json) ? json[this.login.tokenField] : undefined;
    // ---
    // Anything but a 200 with a token is a failed login: count it, remember
    // when we may try again, and stop this journey. The error message never
    // contains the password.
    if (res.status !== 200 || typeof token !== 'string' || !token) {
      this.observe(true);
      this.retryAfter = now + 1000;
      throw new AuthError();
    }
    this.observe(false);
    this.cached = `${this.login.scheme} ${token}`;
    return this.cached;
  }

  invalidate(): void { this.cached = ''; }
}
