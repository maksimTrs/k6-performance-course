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
const echoTime = new Trend('ws_echo_time', true);

export const options = {
  vus: 3,
  iterations: 6,
  thresholds: {
    ws_echo_time: ['p(95)<200'],
    checks: ['rate==1'],
    // Built in: time to open the connection (the HTTP upgrade handshake).
    ws_connecting: ['p(95)<500'],
  },
};

// ---
// Use the module k6/websockets. It follows the browser WebSocket standard.
// Old tutorials use k6/ws (a blocking callback API) or
// k6/experimental/websockets (the old name). Both still load, both are the past.
// new WebSocket() returns at once. Nothing has happened yet; everything
// that follows is an event handler.
export default function () {
  const ws = new WebSocket(WS_URL);
  const me = `vu${__VU}-iter${__ITER}`;
  let sentAt = 0;
  let gotMyMessage = false;

  // ---
  // 'open' fires when the handshake is done. Only now may we send.
  // WebSocket frames are text or binary; JSON is just a convention.
  // We put our own id in the message so we can recognise it later.
  ws.addEventListener('open', () => {
    sentAt = Date.now();
    ws.send(JSON.stringify({ ws_visitor_id: me, msg: 'order_pizza' }));
  });

  // ---
  // 'message' fires for EVERY message on the connection. On a broadcast
  // server that includes messages from the other virtual users.
  // The common mistake: assert on "the first message". Under load the first
  // message is usually somebody else's. Filter for your own id.
  ws.addEventListener('message', (event) => {
    const data = JSON.parse(event.data);
    if (data.ws_visitor_id !== me) return;
    echoTime.add(Date.now() - sentAt);
    gotMyMessage = data.msg === 'order_pizza';
    // We got what we came for. Close, or the iteration never ends.
    ws.close();
  });

  // ---
  // The iteration stays alive while the socket is open, so a server that
  // never answers would hang the virtual user. Always add a deadline.
  // setTimeout is a global in k6, the same as in a browser.
  const deadline = setTimeout(() => {
    console.error(`${me}: no echo within 3 s, closing`);
    ws.close();
  }, 3000);

  // ---
  // 'close' is the end of this user's session and the place for the verdict.
  // Checks called here are counted like any other check.
  // 'error' fires on a failed connect; without a handler you see nothing.
  ws.addEventListener('close', () => {
    clearTimeout(deadline);
    check(gotMyMessage, { 'my own message came back': (ok) => ok === true });
  });
  ws.addEventListener('error', (e) => {
    console.error(`${me}: websocket error: ${e.error}`);
  });
}
