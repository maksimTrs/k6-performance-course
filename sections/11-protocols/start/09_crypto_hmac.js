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


// ---
// Way 1: k6/crypto. One synchronous call, the result as a hex string.
// It is the simplest, and the right choice when you only need a hash or an HMAC.


// ---
// Way 2: WebCrypto, the browser standard, available as the global `crypto.subtle`.
// It is asynchronous and works on bytes, so there is more to type:
// import the secret as a key, sign, then turn the bytes into hex.
// You need it for what k6/crypto cannot do: RSA, ECDSA, AES, and since
// k6 v2.4 Ed25519. Note the name clash: we imported k6/crypto as `crypto`,
// so the WebCrypto global is reached as globalThis.crypto.


// ---
// One helper sends a signed order. The body is turned into a string ONCE
// and that same string is both signed and sent. The classic bug is to sign
// one JSON.stringify() and send another: the bytes differ, the server says 401.


// ---
// The test function is async because WebCrypto is. Both ways must produce
// the SAME signature, and the server must accept both.
// The timestamp is taken inside the iteration: a timestamp from the init
// stage would be stale after a minute and every request would fail.


// ---
// Negative tests, once. A signed API must REJECT a changed body and an old
// timestamp. If these two return 201, the signature protects nothing,
// and that is a finding worth more than any response time.
