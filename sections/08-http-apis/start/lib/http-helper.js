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

    // ---
    // The expected status is part of the call. It drives the error rate
    // (http_req_failed) AND the check below, so the two can never disagree.


  // ---
  // One check for every request, named after the request. If it fails, log enough
  // to debug: method, name, status and the start of the body. Never the token.


// ---
// For steps the rest of the flow depends on. No token means no point going on,
// so stop this iteration here instead of producing ten confusing errors after it.
