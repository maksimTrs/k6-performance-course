# Section 12: gRPC client streaming

A hands-on task for this section: client streaming, and the quiz. Instructions, a question to answer and the solution are included.

About 45 minutes.

## Instructions

### Practice task

Lesson 11.3 used a **server** stream (one request, many answers). The tracker service also has a
**client** stream: `tracker.v1.Tracker/UploadRatings`. The client sends many `Rating` messages
(`{orderId, stars}`), then says it is done, and the server answers **once** with `{count, average}`.
Write `upload_ratings.js`:

- Load `servers/grpc-lab/proto/tracker.proto`, connect once per VU to `localhost:18210` (plaintext).
- In each iteration open a stream, write 5 ratings with stars 1, 2, 3, 4, 5, then end the stream.
- Check the single answer: `count` is 5 and `average` is 3.
- Record the time from the first `write` to the answer in a Trend named `ratings_upload_time`,
   with a threshold `p(95)<200`.
- Second scenario or a `teardown`: send one rating with `stars: 9`. The stream must fail with
   `INVALID_ARGUMENT`, and the error details must name the field `stars`. Check it.

Run it at 5 uploads per second for 10 seconds (`constant-arrival-rate`). Start the servers first: `make up` in `sections/11-protocols`.
Hint: a stream has no `Response`. The answer arrives in the `data` event, a failure in the `error`
event, and the error object has `code`, `message` and `details`. Print the details once before you
write the check: in a stream error the field names are snake_case (`field_violations`), not the
camelCase (`fieldViolations`) you saw in `response.error.details`. Also: do not `sleep()` in the
iteration, it blocks the stream events; use an arrival-rate scenario to set the pace.
Solution: `solution/upload_ratings.js`.

### Quiz

- A GraphQL test shows `http_req_failed: 0.00%`, but users report errors. What did the test not check?
- a) the response time  b) the `errors` array in the body  c) the HTTP method  d) the URL
- 
**b.** GraphQL reports resolver errors with HTTP 200. Count them in your own Rate metric.

- 
Ten GraphQL operations all appear as one line in the k6 summary. Why, and what fixes it?

- 
**They are all `POST /graphql`.** Tag each request with the operation name: `tags: { name: operationName }`.

- 
Where must `client.load('tracker.proto')` be called?

- a) in `setup()`  b) in the default function  c) in the init stage (top of the file)  d) anywhere
- 
**c.**

- 
When can a gRPC script work with no `.proto` file at all?

- 
**When the server has reflection switched on** and the script connects with `reflect: true`.

- 
A plaintext gRPC server answers every connect with a TLS handshake error. Which option is missing?

- 
**`plaintext: true`** in `client.connect()`. The default is TLS.

- 
In k6 v2.4, where do you read which field a gRPC server rejected?

- a) `response.message`  b) `response.error.details`  c) `response.headers`  d) the k6 log
- 
**b.** Each detail has an `@type`; a `google.rpc.BadRequest` has `fieldViolations`.

- 
A WebSocket test on a broadcast server asserts on the first message received and fails under load only. Why?

- 
**The first message usually belongs to another virtual user.** Filter for your own id.

- 
Why is `sleep()` wrong inside WebSocket event handlers?

- 
**It blocks the virtual user, so no other event (such as `message`) is handled while it sleeps.** Use `setTimeout` / `setInterval`.

- 
Which module is the current WebSocket API?

- a) `k6/ws`  b) `k6/experimental/websockets`  c) `k6/websockets`
- 
**c.**

- 
`import redis from 'k6/x/redis'` works with a standard k6. `import ... from 'k6/x/kafka'` does not. Why?

**Automatic extension loading only knows extensions in the registry** (`k6 x explore`). xk6-kafka is not in it, so it needs a binary built with xk6.

- 
What does the first run of a script with a `k6/x/` import need that later runs do not?

**Internet access**, to download the k6 binary that contains the extension. Later runs use the cache in `~/.cache/k6`.

- 
Which line pins an automatically loaded extension, and where must it be?

**`'use k6 with k6/x/faker >= 0.4.0';` before the imports.** Check it with `k6 deps`.

- 
An extension written for k6 v1 is added with `xk6 build v2.4.0 --with ...`. The build prints a warning about conflicting k6 versions. What happens?

**The extension is compiled in but not active**: it registered itself with `go.k6.io/k6`, and the binary runs `go.k6.io/k6/v2`. Use the extension's v2 module path.

- 
A signed request works once and fails with 401 a minute later with the same script. Most likely cause?

a) the secret expired  b) the timestamp was created in the init stage  c) k6 changed the body
- **b.** Take the timestamp inside the iteration, for every request.

- 
When do you need WebCrypto (`crypto.subtle`) instead of `k6/crypto`?

**For anything beyond hashes and HMAC:** RSA, ECDSA, AES, and since v2.4 Ed25519 and X25519.

## Question

Share your result: paste the key part of your script or command and the numbers or output you got, and write one or two sentences on what they mean.

## Solution

The full solution is in the course files, in `sections/11-protocols/assignments/` (brief.md, solution).
