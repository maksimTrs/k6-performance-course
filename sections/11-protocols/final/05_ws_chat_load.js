// A chat-style load test on the QuickPizza ws service
// Target: ws://localhost:3333/ws (broadcast to all connected clients)
// Run:    k6 run 05_ws_chat_load.js

// --- keep
// Already in the start file. Not typed on camera.
import { check } from 'k6';
import { WebSocket } from 'k6/websockets';
import { Counter, Trend } from 'k6/metrics';

const WS_URL = (__ENV.BASE_URL || 'http://localhost:3333').replace(/^http/, 'ws') + '/ws';
const SESSION_MS = Number(__ENV.SESSION_MS || 10000);

// ---
// A chat room has two kinds of people. A few TALK. Most only LISTEN.
// That ratio is the workload model of a chat test, and it matters:
// on a broadcast server one message is delivered to EVERY connection,
// so the server's work is  messages x listeners , not messages alone.
// Two scenarios, two functions, one ratio you can read at a glance.
export const options = {
  scenarios: {
    listeners: {
      executor: 'per-vu-iterations',
      vus: 15,
      iterations: 1,
      exec: 'listener',
      maxDuration: '30s',
    },
    talkers: {
      executor: 'per-vu-iterations',
      vus: 3,
      iterations: 1,
      exec: 'talker',
      startTime: '1s',
      maxDuration: '30s',
    },
  },
  thresholds: {
    chat_delivery_time: ['p(95)<250'],
    chat_messages_delivered: ['count>100'],
    checks: ['rate==1'],
  },
};

// ---
// The number that matters in chat is DELIVERY time: from the moment a talker
// sends to the moment a listener receives. No built-in metric has it,
// because k6 cannot know which received frame belongs to which sent frame.
// So the talker writes the send time INTO the message.
// This works because talker and listener run on the same clock (one k6 process).
const deliveryTime = new Trend('chat_delivery_time', true);
const delivered = new Counter('chat_messages_delivered');
const sent = new Counter('chat_messages_sent');

// ---
// The server is shared: another test on the same server would land in our
// numbers. So every message carries a room name and we ignore other rooms.
// The name must be the SAME for all virtual users, so it is made in setup(),
// which runs once. A constant at the top of the file would not work:
// that code runs once PER virtual user, and Date.now() differs each time.
export function setup() {
  return { room: `room-${Date.now()}` };
}

// ---
// A listener connects, stays for the whole session and measures every
// message it receives. It never sends.
// Each iteration is ONE user session with a fixed length. That is the
// pattern for every long-lived connection: the session ends on a timer.
export function listener(data) {
  const ws = new WebSocket(WS_URL);
  let received = 0;

  ws.addEventListener('open', () => {
    setTimeout(() => ws.close(), SESSION_MS);
  });
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.room !== data.room) return;
    received++;
    delivered.add(1);
    deliveryTime.add(Date.now() - msg.sentAt);
  });
  ws.addEventListener('close', () => {
    check(received, { 'listener received messages': (n) => n > 0 });
  });
}

// ---
// A talker sends one message every 500 ms, like a person typing short lines.
// setInterval, not a for-loop with sleep(): sleep() BLOCKS the virtual user,
// and while it is blocked no 'message' event can be handled.
// In WebSocket code, time passes through timers, never through sleep.
export function talker(data) {
  const ws = new WebSocket(WS_URL);
  const me = `talker-${__VU}`;
  let n = 0;

  ws.addEventListener('open', () => {
    const typing = setInterval(() => {
      n++;
      ws.send(JSON.stringify({ room: data.room, ws_visitor_id: me, msg: `line ${n}`, sentAt: Date.now() }));
      sent.add(1);
    }, 500);

    // ---
    // Stop one second before the listeners leave, so the last messages
    // still have somebody to arrive at. Then clear the timer BEFORE closing:
    // a timer that fires on a closed socket is an error in every iteration.
    setTimeout(() => {
      clearInterval(typing);
      ws.close();
    }, SESSION_MS - 2000);
  });

  // ---
  // A ping asks "are you still there?" at the protocol level; the server
  // answers with a pong. Real chat clients do this to detect dead connections,
  // and load balancers drop connections that stay silent.
  // The time between ping and pong is a clean measure of server latency.
  ws.addEventListener('open', () => ws.ping());
  ws.addEventListener('pong', () => {
    check(true, { 'talker got a pong': (ok) => ok });
  });
}
