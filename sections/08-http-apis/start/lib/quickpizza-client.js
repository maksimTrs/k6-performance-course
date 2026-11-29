// lib/quickpizza-client.js: the API as a class with one method per action.
// The test script talks to this client and never builds a URL itself.

// --- keep
// The request helper does the HTTP work.
import { request, mustSucceed } from './http-helper.js';

// ---
// One client object per virtual user. It remembers the base URL and, after login,
// the token. State that belongs to a user lives in that user's client.


  // ---
  // Each method is one business action and returns only what the test needs:
  // not the raw response, the useful value. register answers 201, so we say so.


  // ---
  // login stores the token inside the client. Every later call sends it
  // automatically. The test script never touches a header again.


  // ---
  // Paths with an id get a fixed name, so all ratings share one metric series.
  // The URL-grouping fix from the tags lesson now lives in exactly one place.
