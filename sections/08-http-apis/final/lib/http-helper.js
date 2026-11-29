// lib/http-helper.js: ONE function that sends every request.
// Imported by lib/quickpizza-client.js. Not run on its own.

// --- keep
// Imports. fail() stops the current iteration with a message.
import http from 'k6/http';
import { check, fail } from 'k6';

// ---
// Everything we repeated in this section, written once:
// build the URL from a base, stringify the body, add the JSON header,
// add the token when there is one, and give the request a stable name tag.
export function request(
  method,
  baseUrl,
  path,
  { body = null, token = null, name = null, expected = 200 } = {},
) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Token ${token}`;
  const params = {
    headers: headers,
    tags: { name: name || `${method} ${path}` },
    // ---
    // The expected status is part of the call. It drives the error rate
    // (http_req_failed) AND the check below, so the two can never disagree.
    responseCallback: http.expectedStatuses(expected),
  };
  const payload = body === null ? null : JSON.stringify(body);
  const res = http.request(method, `${baseUrl}${path}`, payload, params);

  // ---
  // One check for every request, named after the request. If it fails, log enough
  // to debug: method, name, status and the start of the body. Never the token.
  const ok = check(res, { [`${params.tags.name} -> ${expected}`]: (r) => r.status === expected });
  if (!ok) {
    console.error(
      `${params.tags.name}: wanted ${expected}, got ${res.status} ${String(res.body).slice(0, 120)}`,
    );
  }
  return res;
}

// ---
// For steps the rest of the flow depends on. No token means no point going on,
// so stop this iteration here instead of producing ten confusing errors after it.
export function mustSucceed(res, what) {
  if (res.status < 200 || res.status > 299) {
    fail(`${what} failed with status ${res.status}`);
  }
  return res;
}
