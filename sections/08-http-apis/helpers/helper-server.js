// Tiny helper server for Section 8 (Node 20, no dependencies).
//
// QuickPizza is the main target of this section. It has no endpoint for a few
// things we need to teach, so this server fills ONLY those gaps:
//
//   GET   /old-menu            301 -> /menu                 (one redirect)
//   GET   /redirect/:n         302 chain of n hops -> /landing
//   GET   /menu, /landing      200 JSON
//   POST  /upload              multipart receiver, answers what it received
//   QUERY /search              HTTP QUERY method (RFC 10008), JSON body = the filter
//   GET   /conn                which TCP connection served this request, and how
//                              many requests that connection has served so far
//   GET   /health              200
//
// HTTP  on 18100
// HTTPS on 18101 with a SELF-SIGNED certificate (helpers/certs, see make-cert.sh)
//
// Run:  node helpers/helper-server.js
// It is not a system under test. Never point a load test at it.

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const HTTP_PORT = Number(process.env.HELPER_HTTP_PORT || 18100);
const HTTPS_PORT = Number(process.env.HELPER_HTTPS_PORT || 18101);

const PIZZAS = [
  { id: 1, name: 'Margherita', price: 9, vegetarian: true },
  { id: 2, name: 'Pepperoni', price: 12, vegetarian: false },
  { id: 3, name: 'Funghi', price: 11, vegetarian: true },
  { id: 4, name: 'Quattro Formaggi', price: 14, vegetarian: true },
  { id: 5, name: 'Diavola', price: 13, vegetarian: false },
  { id: 6, name: 'Truffle Special', price: 21, vegetarian: true },
];

let connectionCounter = 0;

function json(res, status, body, headers = {}) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(text),
    ...headers,
  });
  res.end(text);
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

// Minimal multipart/form-data parser. Good enough for a teaching helper.
function parseMultipart(buffer, contentType) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
  if (!m) return null;
  const boundary = Buffer.from('--' + (m[1] || m[2]));
  const parts = [];
  let pos = buffer.indexOf(boundary);
  while (pos !== -1) {
    const next = buffer.indexOf(boundary, pos + boundary.length);
    if (next === -1) break;
    // skip the CRLF after the boundary, drop the CRLF before the next one
    const part = buffer.subarray(pos + boundary.length + 2, next - 2);
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd !== -1) {
      const rawHeaders = part.subarray(0, headerEnd).toString('utf8');
      const data = part.subarray(headerEnd + 4);
      const name = /name="([^"]*)"/i.exec(rawHeaders);
      const filename = /filename="([^"]*)"/i.exec(rawHeaders);
      const ctype = /content-type:\s*([^\r\n]+)/i.exec(rawHeaders);
      parts.push({
        field: name ? name[1] : null,
        filename: filename ? filename[1] : null,
        contentType: ctype ? ctype[1].trim() : null,
        data,
      });
    }
    pos = next;
  }
  return parts;
}

async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  if (p === '/health') return json(res, 200, { status: 'ok' });

  if (p === '/menu') return json(res, 200, { page: 'menu', pizzas: PIZZAS.length });
  if (p === '/landing') return json(res, 200, { page: 'landing' });

  if (p === '/old-menu') {
    res.writeHead(301, { Location: '/menu', 'Content-Length': 0 });
    return res.end();
  }

  const hop = /^\/redirect\/(\d+)$/.exec(p);
  if (hop) {
    const n = Number(hop[1]);
    const target = n > 1 ? `/redirect/${n - 1}` : '/landing';
    res.writeHead(302, { Location: target, 'Content-Length': 0 });
    return res.end();
  }

  if (p === '/conn') {
    const s = req.socket;
    if (!s._helperId) {
      s._helperId = ++connectionCounter;
      s._helperRequests = 0;
    }
    s._helperRequests += 1;
    return json(res, 200, {
      connectionId: s._helperId,
      requestsOnThisConnection: s._helperRequests,
    });
  }

  if (p === '/upload' && req.method === 'POST') {
    const body = await readBody(req);
    const parts = parseMultipart(body, req.headers['content-type']);
    if (!parts) return json(res, 400, { error: 'expected multipart/form-data with a boundary' });
    const files = [];
    const fields = {};
    for (const part of parts) {
      if (part.filename !== null) {
        files.push({
          field: part.field,
          filename: part.filename,
          contentType: part.contentType,
          size: part.data.length,
          sha256: crypto.createHash('sha256').update(part.data).digest('hex'),
        });
      } else {
        fields[part.field] = part.data.toString('utf8');
      }
    }
    if (files.length === 0) return json(res, 400, { error: 'no file part found', fields });
    return json(res, 201, { files, fields, totalBytes: body.length });
  }

  if (p === '/search') {
    if (req.method !== 'QUERY') {
      return json(res, 405, { error: 'use the QUERY method' }, { Allow: 'QUERY' });
    }
    const body = await readBody(req);
    let filter;
    try {
      filter = JSON.parse(body.toString('utf8') || '{}');
    } catch (e) {
      return json(res, 400, { error: 'body must be JSON' });
    }
    let items = PIZZAS;
    if (typeof filter.maxPrice === 'number')
      items = items.filter((x) => x.price <= filter.maxPrice);
    if (filter.vegetarian === true) items = items.filter((x) => x.vegetarian);
    if (typeof filter.nameContains === 'string') {
      items = items.filter((x) => x.name.toLowerCase().includes(filter.nameContains.toLowerCase()));
    }
    return json(res, 200, { filter, total: items.length, items });
  }

  return json(res, 404, { error: 'not found', path: p });
}

http.createServer(handler).listen(HTTP_PORT, '0.0.0.0', () => {
  console.log(`helper http  listening on ${HTTP_PORT}`);
});

const certDir = path.join(__dirname, 'certs');
const keyFile = path.join(certDir, 'server.key');
const crtFile = path.join(certDir, 'server.crt');
if (fs.existsSync(keyFile) && fs.existsSync(crtFile)) {
  https
    .createServer({ key: fs.readFileSync(keyFile), cert: fs.readFileSync(crtFile) }, handler)
    .listen(HTTPS_PORT, '0.0.0.0', () => {
      console.log(`helper https listening on ${HTTPS_PORT} (self-signed)`);
    });
} else {
  console.log('no certs found: run helpers/make-cert.sh to enable https on ' + HTTPS_PORT);
}
