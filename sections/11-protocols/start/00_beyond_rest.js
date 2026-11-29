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


// ---
// 2. GraphQL. ONE url for everything; the CLIENT says which fields it wants.
// Same endpoint, two queries: the answer size follows the query, not the URL.


// ---
// 3. gRPC. A typed contract (the proto), binary messages, HTTP/2 underneath.
// We call a METHOD, not a URL, and the status is a gRPC status, not an HTTP one.


// ---
// 4. WebSocket. One connection that STAYS open; either side can send at any time.
// QuickPizza broadcasts: what one client sends, every connected client receives.
