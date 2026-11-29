// Kafka needs a custom k6 binary
// Target: local Kafka (localhost:18222) from servers/docker-compose.yml
// Build:  see the custom binary lesson (08_custom_binary.install.md), or:  make k6-custom        (in sections/11-protocols)
// Run:    ./08_xk6/k6-custom run 06_kafka.js
//         A standard `k6 run 06_kafka.js` FAILS: k6/x/kafka is not in the automatic registry.

// --- keep
// Already in the start file. Not typed on camera.
import { check, sleep } from 'k6';
// ---
// xk6-kafka is a COMMUNITY extension and it is not in the registry that
// automatic loading uses. So this import only works in a k6 binary that was
// built with it. Same import line as before, different way to get the binary.
// It gives us a producer, a consumer and an admin client.
import {
  AdminClient,
  Consumer,
  Producer,
  SchemaRegistry,
  SCHEMA_TYPE_JSON,
  SCHEMA_TYPE_STRING,
} from 'k6/x/kafka';

// --- keep
// Already in the start file. Not typed on camera.
const BROKERS = [__ENV.KAFKA_BROKER || 'localhost:18222'];
// Messages stay in a topic after a run. For a clean measurement give each run its own topic:
//   -e KAFKA_TOPIC=k6-orders-$(date +%s)
const TOPIC = __ENV.KAFKA_TOPIC || 'k6-orders';

export const options = {
  vus: 2,
  duration: '10s',
  thresholds: {
    // The extension brings its own metrics. No message may fail to be written.
    kafka_writer_error_count: ['count==0'],
    checks: ['rate==1'],
  },
};

// ---
// Kafka messages are bytes. Something must turn our object into bytes and back.
// The SchemaRegistry helper does that; with no URL it works locally and
// does not need a real schema registry server.
// Producer and consumer are created in the init stage, one per virtual user.
// The group id holds the VU number: consumers in the SAME group share the
// messages between them, and then each VU would see only a part.


// ---
// The topic is created ONCE, in setup(). Creating it in the init stage
// would run once per virtual user, and they would race each other.
// The short sleep gives the broker time to announce the new topic.


// ---
// Produce: a batch of 10 order events per iteration.
// A key decides the partition, so all events of one order stay in order.
// produce() sends the whole batch; one call, many messages. That is how
// real producers work, and why "messages per second" is the number to watch,
// not iterations per second.


  // ---
  // Consume: read up to 10 messages and look INSIDE one.
  // A check on the count alone would pass for 10 empty messages.


// ---
// Close what you opened. An unclosed producer can lose the messages
// that were still waiting in its buffer when the test ended.
