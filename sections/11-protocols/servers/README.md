# Section 11 local servers

Small local targets for the protocols that QuickPizza and SlowShop do not offer. Local use only.

```bash
docker compose -p protolab up -d --build     # or: make up   (from sections/11-protocols)
docker compose -p protolab down -v
```

| Service | Port | Used by | What it is |
|---|---|---|---|
| `http-lab` | 18201 | 11.1, 11.9 | Node. `POST /graphql` (pizzas, ratings; errors come back as HTTP 200 + `errors`), `POST /signed/orders` (HMAC-SHA256), `POST /signed/keys` + `POST /signed/ed25519` (Ed25519), `GET /health` |
| `grpc-lab` | 18210 | 11.2, 11.3 | Go. `tracker.v1.Tracker`: unary `PlaceOrder`/`GetOrder`, server stream `TrackOrder`, client stream `UploadRatings`, bidi `Chat`. Plaintext. Reflection on (`REFLECTION=off` to switch it off). Errors carry `google.rpc.BadRequest`, `ErrorInfo`, `RetryInfo` and the custom `tracker.v1.OrderProblem`. Proto: `grpc-lab/proto/tracker.proto` |
| `redis` | 18220 | 11.6 | Redis 7 |
| `postgres` | 18221 | 11.6 | Postgres 16, db/user/password `lab`. 200 pizzas, 200,000 orders, no index on `orders.customer` (on purpose) |
| `kafka` | 18222 | 11.6, 11.8 | Apache Kafka 4.1, one node, KRaft. Advertised as `localhost:18222`, so k6 must run on the same machine |

WebSockets (11.4, 11.5) use QuickPizza's own endpoint, `ws://localhost:3333/ws`. It broadcasts every
message to all connected clients.

How the signed endpoint works: the client signs the text
`METHOD\nPATH\nTIMESTAMP\nSHA256_HEX(BODY)` with HMAC-SHA256 and the demo secret, sends the hex result in
`X-Signature`, plus `X-Key-Id: demo-key` and `X-Timestamp` (unix seconds, at most 60 s old).
The key and secret in `http-lab/server.mjs` are demo values for this local server.
