// the script that proves the custom binary works
// Run:    ./k6-custom run 08_custom_binary_test.js      (inside final/08_xk6)
//         k6 run 08_custom_binary_test.js               fails: standard k6 has no k6/x/checksum

// --- keep
// Already in the start file. Not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
// ---
// This module does not exist anywhere on the internet. It is the Go code in
// ./checksum, compiled into OUR binary. That is the case automatic loading
// can never cover: your own extension, or a private one.
import checksum from 'k6/x/checksum';

// --- keep
// Already in the start file. Not typed on camera.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export const options = {
  vus: 1,
  iterations: 3,
  thresholds: { checks: ['rate==1'] },
};

// ---
// The Go method Crc32Hex(text) is called here as crc32Hex(text):
// k6 lower-cases the first letter of every exported Go method.
// "hello" has a well-known CRC32, 3610a686. If we get that, the Go code
// really ran inside k6.


  // ---
  // A realistic use: some APIs want a checksum of the body in a header.
  // k6/crypto has md5 and sha, but no crc32. In pure JavaScript you would
  // write the algorithm yourself and pay for it in every iteration.
