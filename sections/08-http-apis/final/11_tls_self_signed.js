// TLS, self-signed certificates, insecureSkipTLSVerify
// QuickPizza local speaks plain http, so this lesson uses the helper server's https
// port 18101, which presents a SELF-SIGNED certificate (./helpers/start.sh creates it).
// Run 1 (fails on purpose):  k6 run 11_tls_self_signed.js
// Run 2 (skip verification): k6 run -e INSECURE=true 11_tls_self_signed.js
// Run 3 (trust the cert):    SSL_CERT_FILE=../helpers/certs/server.crt k6 run 11_tls_self_signed.js

// --- keep
// Imports and the https URL.
import http from 'k6/http';
import { check } from 'k6';

const HTTPS_URL = __ENV.HTTPS_URL || 'https://localhost:18101';

// ---
// TLS does two jobs: it encrypts the traffic and it PROVES who the server is.
// The proof is a certificate signed by an authority your machine trusts.
// A self-signed certificate is signed by nobody, so k6 refuses it, like a browser does.
// insecureSkipTLSVerify turns the identity check off. Encryption still happens.
// We switch it from the command line so the first run shows the failure.
export const options = {
  insecureSkipTLSVerify: __ENV.INSECURE === 'true',
  // ---
  // You can also pin the allowed protocol versions. A server that still accepts
  // TLS 1.0 or 1.1 is a finding; this makes the test use modern TLS only.
  tlsVersion: { min: 'tls1.2', max: 'tls1.3' },
};

export default function () {
  // ---
  // Make the request and look at what came back. When verification fails there is
  // NO response: status is 0 and the reason is in res.error. Read that text.
  // "x509: unknown authority" is the self-signed message.
  const res = http.get(`${HTTPS_URL}/health`);
  console.log(`status=${res.status} error_code=${res.error_code} error="${res.error}"`);

  // ---
  // When the handshake works, the response tells you how the connection was secured.
  // Worth a check: it catches an environment that quietly fell back to old TLS.
  console.log(
    `tls_version=${res.tls_version} cipher=${res.tls_cipher_suite} protocol=${res.proto}`,
  );
  check(res, {
    'https request succeeded': (r) => r.status === 200,
    'TLS 1.2 or newer': (r) => r.tls_version === 'tls1.3' || r.tls_version === 'tls1.2',
  });

  // ---
  // Why TLS belongs in a performance course: the handshake costs time, and it is paid
  // on every NEW connection. tls_handshaking shows it. With connection reuse the
  // second request pays nothing. Compare the two numbers.
  const again = http.get(`${HTTPS_URL}/health`);
  console.log(
    `handshake first request: ${res.timings.tls_handshaking.toFixed(2)} ms, second: ${again.timings.tls_handshaking.toFixed(2)} ms`,
  );

  // ---
  // When is skipping verification fine? Test environments with self-signed certs, yes.
  // Production, never: you would not notice a wrong or expired certificate.
  // The better fix is run 3: tell k6 to TRUST the test certificate (SSL_CERT_FILE on
  // Linux) and leave verification on. Then a broken certificate still fails the test.
  check(again, {
    'second request: no new handshake': (r) =>
      r.status === 200 && r.timings.tls_handshaking === 0,
  });
}
