// The real phone line: the only file in the framework that calls k6/http.
import http from 'k6/http';
import type { HttpRequest, HttpResponse, HttpTransport } from '../http/HttpTransport.ts';
import { traceHeaders } from './trace.ts';

export class K6HttpTransport implements HttpTransport {
  constructor(private readonly timeoutMs: number, private readonly runId: string) {}

  send(req: HttpRequest): HttpResponse {
    // --- keep
    // One place sets the rules for every request: a timeout, no hidden redirects,
    // JSON, the trace headers, and the run id so the server side can tell test
    // traffic apart. Tags use the STATIC endpoint name, so a URL with an order id
    // in it never becomes a new metric series.
    const response = http.request(req.method, req.url, req.body ?? null, {
      timeout: this.timeoutMs,
      redirects: 0,
      responseType: 'text',
      headers: { 'Content-Type': 'application/json', ...traceHeaders(), 'X-Perf-Run-ID': this.runId, ...req.headers },
      tags: { name: req.endpoint, endpoint: req.endpoint, kind: req.kind },
      responseCallback: http.expectedStatuses(req.expectedStatus),
    });
    return { status: response.status, body: (response.body as string) ?? '', durationMs: response.timings.duration };
  }
}
