// The one place that talks HTTP. Both API clients are built on it.
// It does three boring things the same way every time:
//   1. JSON in, JSON out
//   2. a `name` tag on every request, so /api/products/17 and /api/products/18 are ONE metric series
//   3. the auth header, once it has a token

import http, { type RefinedResponse, type ResponseType } from 'k6/http';

export type Res = RefinedResponse<ResponseType | undefined>;

/** A response plus its parsed body. `data` is null when the body was not the JSON we expected. */
export interface Reply<T> {
  res: Res;
  data: T | null;
}

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export class HttpClient {
  private authHeader: string | null = null;

  constructor(
    private readonly baseUrl: string,
    private readonly app: string,
  ) {}

  /** scheme is "Bearer" for SlowShop and "Token" for QuickPizza. */
  setAuth(scheme: string, token: string): void {
    this.authHeader = `${scheme} ${token}`;
  }

  clearAuth(): void {
    this.authHeader = null;
  }

  /**
   * @param name  the route TEMPLATE, e.g. "GET /api/products/{id}". Never the real URL with ids in it.
   */
  request<T>(method: Method, path: string, name: string, body?: unknown): Reply<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.authHeader) headers.Authorization = this.authHeader;

    const res = http.request(
      method,
      `${this.baseUrl}${path}`,
      body === undefined ? null : JSON.stringify(body),
      { headers, tags: { name, app: this.app } },
    );
    return { res, data: parse<T>(res) };
  }

  get<T>(path: string, name: string): Reply<T> {
    return this.request<T>('GET', path, name);
  }

  post<T>(path: string, name: string, body: unknown = {}): Reply<T> {
    return this.request<T>('POST', path, name, body);
  }

  put<T>(path: string, name: string, body: unknown): Reply<T> {
    return this.request<T>('PUT', path, name, body);
  }

  delete<T>(path: string, name: string): Reply<T> {
    return this.request<T>('DELETE', path, name);
  }
}

// res.json() THROWS on an HTML error page or an empty body, and a throw kills the iteration
// before your check can report the real problem. So: parse carefully, return null, let the check fail.
function parse<T>(res: Res): T | null {
  if (res.status < 200 || res.status >= 300) return null;
  if (typeof res.body !== 'string' || res.body.length === 0) return null;
  try {
    return JSON.parse(res.body) as T;
  } catch {
    return null;
  }
}

/** Builds "?page=1&size=20" from an object, skipping undefined values. */
export function query(params: Record<string, string | number | undefined>): string {
  const parts = Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}
