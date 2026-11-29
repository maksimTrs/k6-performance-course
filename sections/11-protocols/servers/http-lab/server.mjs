// http-lab: a small local server for two Section 11 lessons.
//   POST /graphql            a GraphQL API (pizzas, ratings) - lesson 11.1
//   POST /signed/orders      accepts only HMAC-SHA256 signed requests - lesson 11.9
//   POST /signed/keys        register an Ed25519 public key (JWK)     - lesson 11.9
//   POST /signed/ed25519     accepts only Ed25519 signed requests     - lesson 11.9
//   GET  /health
// It is a teaching target. Run it locally only.

import { createHash, createHmac, createPublicKey, timingSafeEqual, verify } from 'node:crypto';
import { createServer } from 'node:http';
import { buildSchema, graphql } from 'graphql';

const PORT = Number(process.env.PORT || 18201);

// ---------------------------------------------------------------- GraphQL
const schema = buildSchema(`
  type Pizza { id: ID!, name: String!, vegetarian: Boolean!, calories: Int!, toppings: [String!]!, ratings: [Rating!]! }
  type Rating { id: ID!, pizzaId: ID!, stars: Int!, comment: String }
  input RatingInput { pizzaId: ID!, stars: Int!, comment: String }
  type Query {
    pizzas(vegetarian: Boolean, first: Int = 10): [Pizza!]!
    pizza(id: ID!): Pizza
    slowReport(ms: Int = 300): String!
  }
  type Mutation {
    ratePizza(input: RatingInput!): Rating!
  }
`);

const TOPPINGS = ['Mozzarella', 'Basil', 'Mushrooms', 'Olives', 'Pepperoni', 'Ham', 'Onion', 'Peppers'];
const pizzas = Array.from({ length: 50 }, (_, i) => {
  const toppings = [TOPPINGS[i % 8], TOPPINGS[(i * 3 + 1) % 8], TOPPINGS[(i * 5 + 2) % 8]];
  return {
    id: String(i + 1),
    name: `Pizza number ${i + 1}`,
    vegetarian: !toppings.some((t) => t === 'Pepperoni' || t === 'Ham'),
    calories: 500 + ((i * 37) % 400),
    toppings,
  };
});
const ratings = [];
let nextRatingId = 1;
const withRatings = (p) => ({ ...p, ratings: () => ratings.filter((r) => r.pizzaId === p.id) });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const root = {
  pizzas: ({ vegetarian, first }) =>
    pizzas
      .filter((p) => vegetarian === undefined || vegetarian === null || p.vegetarian === vegetarian)
      .slice(0, Math.min(first, 50))
      .map(withRatings),
  pizza: ({ id }) => {
    const found = pizzas.find((p) => p.id === String(id));
    return found ? withRatings(found) : null;
  },
  slowReport: async ({ ms }) => {
    await sleep(Math.min(ms, 2000));
    return `report took ${ms} ms`;
  },
  ratePizza: ({ input }) => {
    if (input.stars < 1 || input.stars > 5) {
      // A resolver error. GraphQL answers HTTP 200 with an "errors" array. That is the trap.
      throw new Error('stars must be between 1 and 5');
    }
    if (!pizzas.some((p) => p.id === String(input.pizzaId))) {
      throw new Error(`pizza ${input.pizzaId} does not exist`);
    }
    const rating = { id: String(nextRatingId++), pizzaId: String(input.pizzaId), stars: input.stars, comment: input.comment ?? null };
    ratings.push(rating);
    if (ratings.length > 5000) ratings.shift(); // bounded, so a long test cannot fill the memory
    return rating;
  },
};

async function handleGraphql(body, res) {
  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    return json(res, 400, { errors: [{ message: 'request body is not JSON' }] });
  }
  const result = await graphql({
    schema,
    source: payload.query ?? '',
    rootValue: root,
    variableValues: payload.variables,
    operationName: payload.operationName,
  });
  // Like most GraphQL servers: 200 even when "errors" is present.
  json(res, 200, result);
}

// ---------------------------------------------------------------- signed requests
// Demo credentials. In a real system the secret comes from a secret store, never from the repo.
const API_KEYS = { 'demo-key': 'demo-secret-do-not-use-in-production' };
const MAX_CLOCK_SKEW_SECONDS = 60;
const ed25519Keys = new Map();

const sha256Hex = (text) => createHash('sha256').update(text).digest('hex');

// The exact string both sides sign. If one side builds it differently, the signature never matches.
const stringToSign = (method, path, timestamp, body) => `${method}\n${path}\n${timestamp}\n${sha256Hex(body)}`;

function freshTimestamp(res, timestamp) {
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!timestamp || Number.isNaN(age) || age > MAX_CLOCK_SKEW_SECONDS) {
    json(res, 401, { error: 'stale_timestamp', hint: `x-timestamp must be unix seconds, within ${MAX_CLOCK_SKEW_SECONDS} s of now` });
    return false;
  }
  return true;
}

function handleHmac(req, body, res) {
  const keyId = req.headers['x-key-id'];
  const timestamp = req.headers['x-timestamp'];
  const signature = String(req.headers['x-signature'] || '');
  const secret = API_KEYS[keyId];
  if (!secret) return json(res, 401, { error: 'unknown_key' });
  if (!freshTimestamp(res, timestamp)) return;

  const expected = createHmac('sha256', secret).update(stringToSign(req.method, req.url, timestamp, body)).digest('hex');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return json(res, 401, { error: 'bad_signature', hint: 'sign METHOD\\nPATH\\nTIMESTAMP\\nSHA256_HEX(BODY) with HMAC-SHA256, hex' });
  }
  json(res, 201, { accepted: true, order: safeJson(body), signedBy: keyId });
}

function handleRegisterKey(body, res) {
  const { keyId, publicKeyJwk } = safeJson(body) ?? {};
  if (!keyId || !publicKeyJwk) return json(res, 400, { error: 'need keyId and publicKeyJwk' });
  try {
    ed25519Keys.set(String(keyId), createPublicKey({ key: publicKeyJwk, format: 'jwk' }));
  } catch (err) {
    return json(res, 400, { error: 'bad_key', detail: String(err.message) });
  }
  if (ed25519Keys.size > 10000) ed25519Keys.delete(ed25519Keys.keys().next().value);
  json(res, 201, { registered: keyId });
}

function handleEd25519(req, body, res) {
  const keyId = String(req.headers['x-key-id'] || '');
  const timestamp = req.headers['x-timestamp'];
  const publicKey = ed25519Keys.get(keyId);
  if (!publicKey) return json(res, 401, { error: 'unknown_key' });
  if (!freshTimestamp(res, timestamp)) return;
  const signature = Buffer.from(String(req.headers['x-signature'] || ''), 'base64');
  const message = Buffer.from(stringToSign(req.method, req.url, timestamp, body));
  if (!verify(null, message, publicKey, signature)) return json(res, 401, { error: 'bad_signature' });
  json(res, 201, { accepted: true, order: safeJson(body), signedBy: keyId });
}

// ---------------------------------------------------------------- plumbing
function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function json(res, status, payload) {
  const text = JSON.stringify(payload);
  res.writeHead(status, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(text) });
  res.end(text);
}

createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') return json(res, 200, { status: 'ok' });
  if (req.method !== 'POST') return json(res, 404, { error: 'not_found' });
  const chunks = [];
  let size = 0;
  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > 1_000_000) req.destroy();
    else chunks.push(chunk);
  });
  req.on('end', () => {
    const body = Buffer.concat(chunks).toString('utf8');
    if (req.url === '/graphql') return void handleGraphql(body, res);
    if (req.url === '/signed/orders') return handleHmac(req, body, res);
    if (req.url === '/signed/keys') return handleRegisterKey(body, res);
    if (req.url === '/signed/ed25519') return handleEd25519(req, body, res);
    json(res, 404, { error: 'not_found' });
  });
}).listen(PORT, '0.0.0.0', () => console.log(`http-lab listening on :${PORT}`));
