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


  // ---
  // Give the server our PUBLIC key, in JWK form (a JSON way to write a key).
  // Exporting the public key is safe. That is the point of a key pair.


  // ---
  // Same text to sign as in the HMAC lesson: method, path, timestamp, hash of the body.
  // This time the hash also comes from WebCrypto: digest() is the async way to get a SHA-256.


  // ---
  // sign() returns raw bytes. Headers are text, so we send them as base64.
  // The server verifies with the public key it stored a moment ago.
