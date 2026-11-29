// Unit tests for the login badge, with a FAKE phone line: no k6, no server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LoginTokenProvider } from '../src/framework/auth/LoginTokenProvider.ts';
import { AuthenticatedClient } from '../src/framework/http/AuthenticatedClient.ts';
import type { HttpRequest, HttpResponse } from '../src/framework/http/HttpTransport.ts';

const reply = (status: number, body: unknown): HttpResponse => ({ status, body: JSON.stringify(body), durationMs: 1 });
const login = { url: 'http://shop/api/auth/login', body: () => '{"email":"a@b","password":"SECRET"}', tokenField: 'token', scheme: 'Bearer' };

test('logs in once, then reuses the badge until it is invalidated', () => {
  let calls = 0;
  const auth = new LoginTokenProvider({ send() { calls++; return reply(200, { token: `t${calls}` }); } }, login, () => {});
  assert.equal(auth.authorization(), 'Bearer t1');
  assert.equal(auth.authorization(), 'Bearer t1');
  assert.equal(calls, 1);
  auth.invalidate();
  assert.equal(auth.authorization(), 'Bearer t2');
});

test('a failed login is counted, waits a second, and never shows the password', () => {
  let calls = 0, failures = 0, now = 0;
  const auth = new LoginTokenProvider({ send() { calls++; return reply(401, { error: 'wrong' }); } }, login,
    (failed) => { if (failed) failures++; }, () => now);
  assert.throws(() => auth.authorization(), (e: Error) => !e.message.includes('SECRET'));
  assert.throws(() => auth.authorization());
  assert.equal(calls, 1);
  now = 1500;
  assert.throws(() => auth.authorization());
  assert.equal(calls, 2);
  assert.equal(failures, 2);
});

test('a 401 throws the badge away but never replays the request', () => {
  let requests = 0, invalidations = 0;
  const client = new AuthenticatedClient(
    { send(req: HttpRequest) { requests++; assert.equal(req.headers?.Authorization, 'Bearer x'); return reply(401, {}); } },
    { authorization: () => 'Bearer x', invalidate() { invalidations++; } });
  client.send({ method: 'POST', url: 'http://shop/api/orders', endpoint: 'create_order', kind: 'api', expectedStatus: 201 });
  assert.equal(requests, 1);
  assert.equal(invalidations, 1);
});
