// The badge clip. It looks exactly like a phone line (same send method), and
// wraps another phone line: before passing a request on, it clips the login
// badge to it. Services never see a token.
import type { HttpRequest, HttpResponse, HttpTransport } from './HttpTransport.ts';
import type { TokenProvider } from '../auth/TokenProvider.ts';

export class AuthenticatedClient implements HttpTransport {
  constructor(private readonly inner: HttpTransport, private readonly auth: TokenProvider) {}

  send(request: HttpRequest): HttpResponse {
    // ---
    // Ask the provider for the Authorization value, add it, pass the request on.
    const authorization = this.auth.authorization();
    const res = this.inner.send({
      ...request,
      headers: { ...request.headers, ...(authorization ? { Authorization: authorization } : {}) },
    });
    // ---
    // A 401 means the badge is no longer accepted: throw the cached one away,
    // so the NEXT request logs in again. We never replay this request on our
    // own: a hidden retry would hide the failure and could repeat a purchase.
    if (res.status === 401) this.auth.invalidate();
    return res;
  }
}
