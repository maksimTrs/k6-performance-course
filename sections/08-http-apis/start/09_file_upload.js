// File upload
// Run: k6 run 09_file_upload.js
// QuickPizza has no upload endpoint that stores a file. POST /api/post only echoes the
// body back, which is enough to SEE a multipart request. To verify an upload properly
// we use the helper server: POST http://localhost:18100/upload answers with the name,
// size and SHA-256 of every file it received. Start it with ./helpers/start.sh

// --- keep
// Imports and URLs.
import http from 'k6/http';
import { check } from 'k6';
import crypto from 'k6/crypto';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const HELPER_URL = __ENV.HELPER_URL || 'http://localhost:18100';

// ---
// open() reads a file from disk. It only works HERE, in the init context, outside
// any function. Call it inside the default function and k6 throws an error.
// The 'b' flag means binary: you get the raw bytes. Without it, k6 reads the file
// as text, which is the wrong thing for an image.

  // ---
  // http.file wraps the bytes with a file name and a content type.
  // Put a file object in the body and k6 switches the request to multipart/form-data
  // and writes the Content-Type header, boundary included. Do NOT set that header yourself:
  // a hand-written multipart Content-Type has no boundary and the server cannot split the parts.


  // ---
  // A 2xx status only says the server answered. Prove the file arrived whole:
  // same name, same size, and the same SHA-256 fingerprint as the bytes we hold.


  // ---
  // Several files in one request: each one is its own part with its own field name.


  // ---
  // What does multipart look like on the wire? QuickPizza's echo endpoint sends the
  // body straight back. Each part starts with the boundary line and its own headers.


  // ---
  // The memory trap. The file is loaded once PER VIRTUAL USER. A 10 MB file with
  // 500 VUs is 5 GB of memory before the test sends a single byte. Keep upload files
  // small, or use few VUs for the upload scenario. Always check the generator's memory.
