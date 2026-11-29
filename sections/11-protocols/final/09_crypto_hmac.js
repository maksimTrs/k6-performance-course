// Crypto, HMAC and signed requests
// Target: the local http-lab server (servers/docker-compose.yml), http://localhost:18201
//         POST /signed/orders accepts ONLY requests with a valid HMAC-SHA256 signature.
// Run:    k6 run 09_crypto_hmac.js

// --- keep
// Already in the start file. Not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';
import crypto from 'k6/crypto';

const BASE = __ENV.SIGNED_URL || 'http://localhost:18201';
const KEY_ID = __ENV.API_KEY_ID || 'demo-key';
// A demo secret for a local demo server. A real secret comes from a secret source (Section 9).
const SECRET = __ENV.API_SECRET || 'demo-secret-do-not-use-in-production';
const encoder = new TextEncoder();

export const options = {
  vus: 3,
  duration: '10s',
  thresholds: {
    checks: ['rate==1'],
    'http_req_failed{signed:yes}': ['rate==0'],
  },
};

// ---
// Many APIs (payment providers, AWS, webhooks) do not accept a plain token.
// Every request must carry a SIGNATURE: a hash of the request made with a
// secret that only client and server know. A recorded request cannot be
// replayed, because the signature covers a timestamp and the exact body.
// For a load test this means: you cannot record once and replay.
// Each virtual user must compute a fresh signature for every request.
// First the text both sides agree to sign. One wrong newline and it fails.
function stringToSign(method, path, timestamp, body) {
  return `${method}\n${path}\n${timestamp}\n${crypto.sha256(body, 'hex')}`;
}

// ---
// Way 1: k6/crypto. One synchronous call, the result as a hex string.
// It is the simplest, and the right choice when you only need a hash or an HMAC.
function signWithK6Crypto(text) {
  return crypto.hmac('sha256', SECRET, text, 'hex');
}

// ---
// Way 2: WebCrypto, the browser standard, available as the global `crypto.subtle`.
// It is asynchronous and works on bytes, so there is more to type:
// import the secret as a key, sign, then turn the bytes into hex.
// You need it for what k6/crypto cannot do: RSA, ECDSA, AES, and since
// k6 v2.4 Ed25519. Note the name clash: we imported k6/crypto as `crypto`,
// so the WebCrypto global is reached as globalThis.crypto.
async function signWithWebCrypto(text) {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(text));
  return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, '0')).join('');
}

// ---
// One helper sends a signed order. The body is turned into a string ONCE
// and that same string is both signed and sent. The classic bug is to sign
// one JSON.stringify() and send another: the bytes differ, the server says 401.
function sendOrder(signature, timestamp, body, tags) {
  return http.post(`${BASE}/signed/orders`, body, {
    headers: {
      'Content-Type': 'application/json',
      'X-Key-Id': KEY_ID,
      'X-Timestamp': String(timestamp),
      'X-Signature': signature,
    },
    tags,
  });
}

// ---
// The test function is async because WebCrypto is. Both ways must produce
// the SAME signature, and the server must accept both.
// The timestamp is taken inside the iteration: a timestamp from the init
// stage would be stale after a minute and every request would fail.
export default async function () {
  const body = JSON.stringify({ pizza: 'Margherita', qty: 1 + (__ITER % 3), vu: __VU });
  const timestamp = Math.floor(Date.now() / 1000);
  const text = stringToSign('POST', '/signed/orders', timestamp, body);

  const sigA = signWithK6Crypto(text);
  const sigB = await signWithWebCrypto(text);
  check(null, { 'both ways give the same signature': () => sigA === sigB });

  check(sendOrder(sigA, timestamp, body, { signed: 'yes', how: 'k6crypto' }), {
    'k6/crypto signature accepted': (r) => r.status === 201,
  });
  check(sendOrder(sigB, timestamp, body, { signed: 'yes', how: 'webcrypto' }), {
    'WebCrypto signature accepted': (r) => r.status === 201,
  });
  sleep(1);
}

// ---
// Negative tests, once. A signed API must REJECT a changed body and an old
// timestamp. If these two return 201, the signature protects nothing,
// and that is a finding worth more than any response time.
export function teardown() {
  // A different tag, so these expected 401s do not count against the threshold above.
  const NEGATIVE = { signed: 'negative' };
  const now = Math.floor(Date.now() / 1000);
  const body = JSON.stringify({ pizza: 'Margherita', qty: 1 });
  const good = signWithK6Crypto(stringToSign('POST', '/signed/orders', now, body));
  const tampered = sendOrder(good, now, JSON.stringify({ pizza: 'Margherita', qty: 100 }), NEGATIVE);

  const old = now - 3600;
  const stale = sendOrder(
    signWithK6Crypto(stringToSign('POST', '/signed/orders', old, body)),
    old,
    body,
    NEGATIVE,
  );

  check(tampered, { 'changed body is rejected (401)': (r) => r.status === 401 });
  check(stale, { 'old timestamp is rejected (401)': (r) => r.status === 401 });
  console.log(`tampered -> ${tampered.status} ${tampered.body}`);
  console.log(`stale    -> ${stale.status} ${stale.body}`);
}
