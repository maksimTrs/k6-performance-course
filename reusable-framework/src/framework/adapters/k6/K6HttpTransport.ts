import http from 'k6/http';
import type { HttpTransport, HttpRequest, HttpResponse } from '../../core/http/HttpTransport.ts';
import { traceHeaders } from './trace.ts';
export class K6HttpTransport implements HttpTransport {
  constructor(private readonly timeoutMs: number, private readonly runId: string) {}
  send(req: HttpRequest): HttpResponse {
    const response = http.request(req.method,req.url,req.body ?? null,{
      timeout: this.timeoutMs, redirects:0, responseType:'text',
      headers:{'Content-Type':'application/json',...traceHeaders(),'X-Perf-Run-ID':this.runId,...req.headers},
      tags:{name:req.endpoint,endpoint:req.endpoint,kind:req.kind},
      responseCallback:http.expectedStatuses(req.expectedStatus),
    });
    return {status:response.status,body:response.body,durationMs:response.timings.duration};
  }
}
