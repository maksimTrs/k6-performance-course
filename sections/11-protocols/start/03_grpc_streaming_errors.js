// gRPC streaming and reading error details
// Target: the local grpc-lab server, localhost:18210
// Run:    k6 run 03_grpc_streaming_errors.js

// --- keep
// Already in the start file. Not typed on camera.
import grpc from 'k6/net/grpc';
import { check } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const ADDR = __ENV.GRPC_ADDR || 'localhost:18210';

const client = new grpc.Client();
client.load(['../servers/grpc-lab/proto'], 'tracker.proto');

// ---
// A stream stays open and messages arrive over time, so "request duration"
// does not describe it. We measure what a user feels instead:
// how long until the order was DELIVERED, and how many updates came.
// The second argument "true" tells k6 the Trend holds times, so it prints ms.


// ---
// Part 1, error details. A gRPC error has a status code and a message.
// A good server also attaches DETAILS: typed objects that say exactly
// what was wrong. Since k6 v2.4 they are in response.error.details,
// each with an "@type" field that names the type.
// Here we send a bad order on purpose and read which FIELDS were wrong.


// ---
// The same idea for "slow down". The server answers RESOURCE_EXHAUSTED
// with two details: ErrorInfo (a machine-readable reason) and RetryInfo
// (how long to wait). A load test should READ the delay, not guess it.
// Without details, all you can do is match on the message text, and
// that breaks the day somebody rewords the message.


// ---
// Part 2, server streaming: one request, many answers.
// A Stream is event based. We register handlers, then write the request.
// 'data' fires once per message, 'error' on a failed stream, 'end' when
// the server has finished. The stream error also has code, message and
// details, but print it once before you write a check: its detail fields
// are snake_case (field_violations) and have no "@type".
// The iteration does not finish until the stream has ended, so there is
// no manual waiting here.


  // ---
  // write() sends the request. end() says "I will send nothing more".
  // For a server stream you must still call end(), or the call stays half open.
  // And no sleep() after this: sleep blocks the virtual user, and while it
  // is blocked no 'data' event is handled. With sleep(1) here every order
  // would "take" exactly one second, whatever the server did.


// --- keep
// Already in the start file. Not typed on camera.
export default function () {
  if (!connected) {
    client.connect(ADDR, { plaintext: true });
    connected = true;
  }
  invalidOrderShowsFieldErrors();
  tooLargeOrderTellsWhenToRetry();

  const placed = client.invoke('tracker.v1.Tracker/PlaceOrder', {
    customer: `vu-${__VU}`,
    pizza: 'Diavola',
    quantity: 1,
  });
  if (placed.status !== grpc.StatusOK) return;
  trackOrder(placed.message.id);
}
