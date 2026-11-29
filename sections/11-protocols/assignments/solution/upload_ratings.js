// Solution - Section 11 practice: gRPC client streaming
// Run:  k6 run upload_ratings.js        (servers up: `make up` in sections/11-protocols)

import grpc from 'k6/net/grpc';
import { check } from 'k6';
import { Trend } from 'k6/metrics';

const ADDR = __ENV.GRPC_ADDR || 'localhost:18210';

const client = new grpc.Client();
client.load(['../../servers/grpc-lab/proto'], 'tracker.proto');

const uploadTime = new Trend('ratings_upload_time', true);

export const options = {
  // A stream iteration is over in a millisecond, so plain VUs would loop thousands of times a second.
  // An arrival rate says how many uploads per second we want. (sleep() would block the stream events.)
  scenarios: {
    uploads: {
      executor: 'constant-arrival-rate',
      rate: 5,
      timeUnit: '1s',
      duration: '10s',
      preAllocatedVUs: 3,
    },
  },
  thresholds: {
    ratings_upload_time: ['p(95)<200'],
    checks: ['rate==1'],
  },
};

let connected = false;

function connectOnce() {
  if (connected) return;
  client.connect(ADDR, { plaintext: true });
  connected = true;
}

export default function () {
  connectOnce();
  const stream = new grpc.Stream(client, 'tracker.v1.Tracker/UploadRatings');
  const started = Date.now();
  let summary = null;

  // A client stream answers ONCE, after we end it. The answer still arrives as a 'data' event.
  stream.on('data', (answer) => {
    summary = answer;
    uploadTime.add(Date.now() - started);
  });
  stream.on('error', (err) => console.error(`unexpected stream error ${err.code}: ${err.message}`));
  stream.on('end', () => {
    check(summary, {
      'summary: 5 ratings counted': (s) => s && s.count === 5,
      'summary: average is 3': (s) => s && s.average === 3,
    });
  });

  for (let stars = 1; stars <= 5; stars++) {
    stream.write({ orderId: `vu${__VU}-it${__ITER}`, stars });
  }
  // Without end() the server keeps waiting for more ratings and never answers.
  stream.end();
}

// One bad rating: the stream must fail, and the details must name the field.
// Careful: in a STREAM error the detail fields are snake_case (field_violations) and there is no
// "@type". In a unary response.error.details they are camelCase (fieldViolations) with "@type".
export function teardown() {
  client.connect(ADDR, { plaintext: true });
  const stream = new grpc.Stream(client, 'tracker.v1.Tracker/UploadRatings');
  let failure = null;

  stream.on('error', (err) => {
    failure = err;
  });
  stream.on('end', () => {
    const fields = failure
      ? failure.details.flatMap((d) => (d.field_violations || []).map((v) => v.field))
      : [];
    check(failure, {
      'bad rating: stream failed with INVALID_ARGUMENT': (e) => e && e.code === grpc.StatusInvalidArgument,
      'bad rating: details name the field "stars"': () => fields.includes('stars'),
    });
    client.close();
  });

  stream.write({ orderId: 'bad', stars: 9 });
  stream.end();
}
