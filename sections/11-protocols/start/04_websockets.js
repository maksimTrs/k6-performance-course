// WebSockets: connect, send, assert
// Target: QuickPizza's real WebSocket endpoint, ws://localhost:3333/ws
//         It BROADCASTS: every message one client sends goes to all connected clients.
// Run:    k6 run 04_websockets.js

// --- keep
// Already in the start file. Not typed on camera.
import { check } from 'k6';
import { WebSocket } from 'k6/websockets';
import { Trend } from 'k6/metrics';

const WS_URL = (__ENV.BASE_URL || 'http://localhost:3333').replace(/^http/, 'ws') + '/ws';

// ---
// A WebSocket is one connection that stays open; both sides send when they want.
// There is no "request" and no "response", so there is no response time.
// We define the number we care about ourselves: I send a message, how long
// until I see it come back? k6 only knows that number if we measure it.


// ---
// Use the module k6/websockets. It follows the browser WebSocket standard.
// Old tutorials use k6/ws (a blocking callback API) or
// k6/experimental/websockets (the old name). Both still load, both are the past.
// new WebSocket() returns at once. Nothing has happened yet; everything
// that follows is an event handler.


  // ---
  // 'open' fires when the handshake is done. Only now may we send.
  // WebSocket frames are text or binary; JSON is just a convention.
  // We put our own id in the message so we can recognise it later.


  // ---
  // 'message' fires for EVERY message on the connection. On a broadcast
  // server that includes messages from the other virtual users.
  // The common mistake: assert on "the first message". Under load the first
  // message is usually somebody else's. Filter for your own id.


  // ---
  // The iteration stays alive while the socket is open, so a server that
  // never answers would hang the virtual user. Always add a deadline.
  // setTimeout is a global in k6, the same as in a browser.


  // ---
  // 'close' is the end of this user's session and the place for the verdict.
  // Checks called here are counted like any other check.
  // 'error' fires on a failed connect; without a handler you see nothing.
