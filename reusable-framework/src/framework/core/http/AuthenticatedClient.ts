import type { HttpTransport, HttpRequest, HttpResponse } from './HttpTransport.ts';
import type { TokenProvider } from '../auth/TokenProvider.ts';
// Decorator: one authentication concern, substitutable through HttpTransport.
export class AuthenticatedClient implements HttpTransport {
  constructor(private readonly inner: HttpTransport, private readonly auth: TokenProvider) {}
  send(request: HttpRequest): HttpResponse {
    const token = this.auth.token();
    const res = this.inner.send({...request,headers:{...request.headers,
      ...(token ? {Authorization:`Bearer ${token}`} : {})}});
    if (res.status === 401) this.auth.invalidate();
    // No implicit replay, including on 401. Failed attempts remain visible to the workload.
    return res;
  }
}
