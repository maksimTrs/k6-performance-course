import type { TokenProvider } from './TokenProvider.ts';
import { type HttpTransport, parseJson, isObject } from '../http/HttpTransport.ts';
import { AuthError } from '../errors.ts';
export interface OAuthConfig { tokenUrl: string; clientId: string; clientSecret: string }
export class OAuthClientCredentials implements TokenProvider {
  private cached = '';
  private refreshAt = 0;
  private retryAfter = 0;
  constructor(private readonly transport: HttpTransport, private readonly config: OAuthConfig,
    private readonly observe: (failed: boolean) => void,
    private readonly clock: () => number = Date.now, private readonly random: () => number = Math.random) {}
  token(): string {
    const now = this.clock();
    if (this.cached && now < this.refreshAt) return this.cached;
    // Bound per-VU authentication pressure after a failure; do not hide it with retries.
    if (now < this.retryAfter) throw new AuthError();
    const c = this.config;
    const body = `grant_type=client_credentials&client_id=${encodeURIComponent(c.clientId)}&client_secret=${encodeURIComponent(c.clientSecret)}`;
    const started = this.clock();
    const res = this.transport.send({method:'POST',url:c.tokenUrl,endpoint:'oauth_token',kind:'auth',
      expectedStatus:200, body, headers:{'Content-Type':'application/x-www-form-urlencoded'}});
    const json = parseJson(res.body);
    if (res.status !== 200 || !isObject(json) || typeof json.access_token !== 'string' ||
        !json.access_token || typeof json.expires_in !== 'number' || !Number.isFinite(json.expires_in) ||
        json.expires_in <= 0 || typeof json.token_type !== 'string' || json.token_type.toLowerCase() !== 'bearer') {
      this.observe(true); this.retryAfter = now + 1000; this.cached = ''; throw new AuthError();
    }
    const ttl = json.expires_in * 1000;
    // Fractional skew handles short TTLs. Jitter spreads subsequent refreshes, not first login.
    const skew = Math.min(30000,ttl * 0.1) * (0.75 + this.random() * 0.25);
    this.refreshAt = started + ttl - skew;
    if (this.refreshAt <= this.clock()) {
      this.observe(true); this.retryAfter = this.clock() + 1000; throw new AuthError();
    }
    this.cached = json.access_token; this.observe(false); return this.cached;
  }
  invalidate(): void { this.cached = ''; this.refreshAt = 0; }
}
