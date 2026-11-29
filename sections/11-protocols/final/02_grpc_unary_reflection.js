// gRPC: unary calls, reflection, proto files
// Target: the local grpc-lab server (servers/docker-compose.yml), localhost:18210, plaintext
// Run:    k6 run 02_grpc_unary_reflection.js
//         k6 run -e USE_REFLECTION=true 02_grpc_unary_reflection.js

// --- keep
// Already in the start file. Not typed on camera.
import grpc from 'k6/net/grpc';
import { check, sleep } from 'k6';

const ADDR = __ENV.GRPC_ADDR || 'localhost:18210';
const USE_REFLECTION = __ENV.USE_REFLECTION === 'true';

export const options = {
  vus: 5,
  duration: '15s',
  thresholds: {
    // gRPC has its own duration metric. http_req_duration stays empty in a gRPC test.
    grpc_req_duration: ['p(95)<200'],
    checks: ['rate>0.99'],
  },
};

// ---
// gRPC messages are binary. To build and read them, k6 must know the
// message types. There are two ways to tell it.
// Way 1, the proto file: load it here, in the init stage.
// The first argument is a list of folders to search for imports,
// the second is the file. client.load() does NOT work inside default().
const client = new grpc.Client();
if (!USE_REFLECTION) {
  client.load(['../servers/grpc-lab/proto'], 'tracker.proto');
}

// ---
// A gRPC connection is long lived: one HTTP/2 connection carries many calls.
// So we connect ONCE per virtual user and keep it, the way a real client does.
// Connecting in every iteration would measure connection setup, not the service.
// k6 has no per-VU setup hook, so we remember "connected" in a variable.
// plaintext: true means no TLS. The default is TLS, and a plaintext
// server then fails with a confusing handshake error.
let connected = false;

function connectOnce() {
  if (connected) return;
  // Way 2, reflection: ask the server for its own API at connect time.
  // No proto file needed, but the server must have reflection switched on,
  // and many production servers do not.
  client.connect(ADDR, { plaintext: true, reflect: USE_REFLECTION, timeout: '5s' });
  connected = true;
}

// ---
// A unary call: one request, one answer.
// The method name is "package.Service/Method", exactly as in the proto file.
// The request is a plain object; k6 turns it into the binary message.
export default function () {
  connectOnce();

  const placed = client.invoke('tracker.v1.Tracker/PlaceOrder', {
    customer: `vu-${__VU}`,
    pizza: 'Margherita',
    quantity: 2,
  });

  // ---
  // gRPC does not use HTTP status codes. It has its own: OK, NOT_FOUND,
  // INVALID_ARGUMENT and so on. k6 gives them as constants.
  // response.message is the answer, already decoded to an object.
  // Note the enum: the server sends a number, k6 shows the NAME.
  const ok = check(placed, {
    'PlaceOrder: status OK': (r) => r && r.status === grpc.StatusOK,
    'PlaceOrder: got an id': (r) => r.message && r.message.id.startsWith('ord-'),
    'PlaceOrder: status is RECEIVED': (r) => r.message && r.message.status === 'RECEIVED',
  });
  if (!ok) return;

  // ---
  // Correlation works as in HTTP: take the id from the first answer
  // and use it in the next call. Metadata is the gRPC word for headers.
  // Per-call params also carry tags, so one method can have its own threshold.
  const fetched = client.invoke(
    'tracker.v1.Tracker/GetOrder',
    { id: placed.message.id },
    { metadata: { 'x-test-id': __ENV.TESTID || 'local' }, tags: { rpc: 'GetOrder' }, timeout: '2s' },
  );
  check(fetched, {
    'GetOrder: status OK': (r) => r && r.status === grpc.StatusOK,
    'GetOrder: same pizza back': (r) => r.message && r.message.pizza === 'Margherita',
  });

  sleep(1);
}

// ---
// teardown runs once, in its own VU, so it needs its own connection.
// Here we only print what a "not found" looks like: a status, not an exception.
export function teardown() {
  client.connect(ADDR, { plaintext: true, reflect: USE_REFLECTION });
  const missing = client.invoke('tracker.v1.Tracker/GetOrder', { id: 'no-such-order' });
  console.log(
    `missing order -> is NotFound: ${missing.status === grpc.StatusNotFound}, message: ${missing.error.message}`,
  );
  client.close();
}
