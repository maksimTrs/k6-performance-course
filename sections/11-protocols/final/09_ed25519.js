// Companion: Ed25519 signatures with WebCrypto (new in k6 v2.4)
// Target: http-lab, POST /signed/keys (register a public key) and POST /signed/ed25519
// Run:    k6 run 09_ed25519.js

// --- keep
// Already in the start file. Not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import encoding from 'k6/encoding';

const BASE = __ENV.SIGNED_URL || 'http://localhost:18201';
const encoder = new TextEncoder();
const toHex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');

export const options = { vus: 2, iterations: 6, thresholds: { checks: ['rate==1'] } };

// ---
// HMAC uses ONE secret that both sides know. Ed25519 is a key PAIR:
// the client signs with a private key that never leaves it, the server
// checks with the public key. This is how modern APIs and webhooks sign.
// k6 could not do this before v2.4. It is WebCrypto only: k6/crypto has no key pairs.
export default async function () {
  const keys = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);

  // ---
  // Give the server our PUBLIC key, in JWK form (a JSON way to write a key).
  // Exporting the public key is safe. That is the point of a key pair.
  const keyId = `vu${__VU}-it${__ITER}`;
  const publicKeyJwk = await crypto.subtle.exportKey('jwk', keys.publicKey);
  const registered = http.post(`${BASE}/signed/keys`, JSON.stringify({ keyId, publicKeyJwk }), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(registered, { 'public key registered': (r) => r.status === 201 });

  // ---
  // Same text to sign as in the HMAC lesson: method, path, timestamp, hash of the body.
  // This time the hash also comes from WebCrypto: digest() is the async way to get a SHA-256.
  const body = JSON.stringify({ pizza: 'Diavola', qty: 1 });
  const timestamp = Math.floor(Date.now() / 1000);
  const bodyHash = toHex(await crypto.subtle.digest('SHA-256', encoder.encode(body)));
  const text = `POST\n/signed/ed25519\n${timestamp}\n${bodyHash}`;

  // ---
  // sign() returns raw bytes. Headers are text, so we send them as base64.
  // The server verifies with the public key it stored a moment ago.
  const signature = await crypto.subtle.sign('Ed25519', keys.privateKey, encoder.encode(text));
  const res = http.post(`${BASE}/signed/ed25519`, body, {
    headers: {
      'Content-Type': 'application/json',
      'X-Key-Id': keyId,
      'X-Timestamp': String(timestamp),
      'X-Signature': encoding.b64encode(signature),
    },
  });
  check(res, { 'Ed25519 signature accepted': (r) => r.status === 201 });
}
