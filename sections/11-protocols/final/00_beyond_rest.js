// Beyond REST: why GraphQL, gRPC and WebSockets exist
// A tour, not a load test: one user, one iteration, one call of each kind.
// Targets: QuickPizza REST + WebSocket on localhost:3333, http-lab GraphQL on 18201, grpc-lab gRPC on 18210
// Run:    k6 run -q --summary-mode=disabled 00_beyond_rest.js
// Opened from final/ on camera and run; nothing is typed in this lesson.

// --- keep
// Imports and addresses. Already in the file.
import http from 'k6/http';
import grpc from 'k6/net/grpc';
import { WebSocket } from 'k6/websockets';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const GRAPHQL = __ENV.GRAPHQL_URL || 'http://localhost:18201/graphql';
const GRPC_ADDR = __ENV.GRPC_ADDR || 'localhost:18210';

export const options = { vus: 1, iterations: 1 };

const client = new grpc.Client();

// ---
// 1. REST. One URL per resource, and the SERVER decides the shape of the answer.
// The client gets every field the endpoint returns, needed or not.
function rest() {
  const res = http.get(`${BASE}/api/ingredients/topping`, {
    headers: { Authorization: 'Token abcdef0123456789' },
  });
  const first = res.json('ingredients.0');
  console.log(`REST      ${res.proto} GET /api/ingredients/topping -> ${res.status}, ${res.body.length} bytes, fields of one item: ${Object.keys(first).join(', ')}`);
}

// ---
// 2. GraphQL. ONE url for everything; the CLIENT says which fields it wants.
// Same endpoint, two queries: the answer size follows the query, not the URL.
function graphql() {
  const ask = (query) =>
    http.post(GRAPHQL, JSON.stringify({ query }), { headers: { 'Content-Type': 'application/json' } });
  const small = ask('{ pizzas(first: 10) { name } }');
  const big = ask('{ pizzas(first: 10) { id name vegetarian calories toppings ratings { stars } } }');
  console.log(`GraphQL   POST /graphql, names only -> ${small.status}, ${small.body.length} bytes; every field -> ${big.status}, ${big.body.length} bytes`);
}

// ---
// 3. gRPC. A typed contract (the proto), binary messages, HTTP/2 underneath.
// We call a METHOD, not a URL, and the status is a gRPC status, not an HTTP one.
function grpcCall() {
  client.connect(GRPC_ADDR, { plaintext: true, reflect: true });
  const r = client.invoke('tracker.v1.Tracker/PlaceOrder', { customer: 'tour', pizza: 'Margherita', quantity: 1 });
  console.log(`gRPC      tracker.v1.Tracker/PlaceOrder -> status ${r.status === grpc.StatusOK ? 'OK' : r.status}, message: ${JSON.stringify(r.message)}`);
  client.close();
}

// ---
// 4. WebSocket. One connection that STAYS open; either side can send at any time.
// QuickPizza broadcasts: what one client sends, every connected client receives.
function websocket() {
  const ws = new WebSocket(BASE.replace(/^http/, 'ws') + '/ws');
  let sentAt = 0;
  ws.addEventListener('open', () => {
    sentAt = Date.now();
    ws.send(JSON.stringify({ ws_visitor_id: 'tour', msg: 'hello' }));
  });
  ws.addEventListener('message', (e) => {
    const data = JSON.parse(e.data);
    if (data.ws_visitor_id !== 'tour') return;
    console.log(`WebSocket ws://localhost:3333/ws -> the server pushed our message back to us after ${Date.now() - sentAt} ms: ${e.data}`);
    ws.close();
  });
}

export default function () {
  rest();
  graphql();
  grpcCall();
  websocket();
}
