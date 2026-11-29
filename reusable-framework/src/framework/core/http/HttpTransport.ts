export type Method = 'GET' | 'POST' | 'DELETE';
export interface HttpRequest {
  method: Method; url: string; endpoint: string; expectedStatus: number;
  kind: 'api' | 'auth' | 'control'; body?: string; headers?: Record<string,string>;
}
export interface HttpResponse { status: number; body: string; durationMs: number }
export interface HttpTransport { send(request: HttpRequest): HttpResponse }
export function parseJson(body: string): unknown {
  try { return JSON.parse(body); } catch { return null; }
}
export function isObject(value: unknown): value is Record<string,unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
