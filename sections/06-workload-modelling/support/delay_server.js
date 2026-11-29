// delay_server.js: a tiny local server we can slow down on purpose.
// The workload modelling lessons use it to SHOW closed vs open models and coordinated omission.
// No dependencies. Run:  node support/delay_server.js      (port 18030)
//
//   GET /work?ms=20      answers after `ms`. No limit on parallel requests.
//                        While a STALL is active every request is held until
//                        the stall ends (think: a long GC pause, a DB lock).
//   GET /queue           a server with a fixed number of workers. Each request
//                        needs SERVICE_MS of one worker. Extra requests wait
//                        in a line. Capacity = workers / service time.
//   GET /admin/config?workers=4&service_ms=100   change /queue at runtime
//   GET /admin/stall?after_ms=8000&for_ms=6000   schedule one stall on /work
//   GET /admin/stats     counters, as JSON
//   GET /admin/reset     clear counters, queue settings and stalls
//   GET /health
const http = require('http');

const PORT = Number(process.env.PORT || 18030);

let workers = 4;
let serviceMs = 100;
let busy = 0;
const waiting = [];
let stallFrom = 0;
let stallUntil = 0;
let stats;

function resetStats() {
  stats = { received: 0, completed: 0, held_by_stall: 0, max_queue: 0, max_in_flight: 0, in_flight: 0 };
}
resetStats();

function send(res, code, body) {
  const text = JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text) });
  res.end(text);
}

function done(res, body) {
  stats.completed++;
  stats.in_flight--;
  send(res, 200, body);
}

// /queue: start the next waiting request if a worker is free.
function pump() {
  while (busy < workers && waiting.length > 0) {
    const job = waiting.shift();
    busy++;
    setTimeout(() => {
      busy--;
      done(job.res, { waited_ms: Date.now() - job.t0 - serviceMs, service_ms: serviceMs });
      pump();
    }, serviceMs);
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const q = url.searchParams;

  if (url.pathname === '/health') return send(res, 200, { status: 'ok' });

  if (url.pathname === '/admin/config') {
    if (q.has('workers')) workers = Math.max(1, Number(q.get('workers')));
    if (q.has('service_ms')) serviceMs = Math.max(1, Number(q.get('service_ms')));
    pump();
    return send(res, 200, { workers, service_ms: serviceMs, capacity_rps: (workers * 1000) / serviceMs });
  }
  if (url.pathname === '/admin/stall') {
    stallFrom = Date.now() + Number(q.get('after_ms') || 0);
    stallUntil = stallFrom + Number(q.get('for_ms') || 5000);
    return send(res, 200, { stall_starts_in_ms: stallFrom - Date.now(), stall_lasts_ms: stallUntil - stallFrom });
  }
  if (url.pathname === '/admin/stats') {
    return send(res, 200, { ...stats, queue_now: waiting.length, workers, service_ms: serviceMs });
  }
  if (url.pathname === '/admin/reset') {
    workers = 4;
    serviceMs = 100;
    stallFrom = 0;
    stallUntil = 0;
    resetStats();
    return send(res, 200, { reset: true });
  }

  if (url.pathname === '/work') {
    stats.received++;
    stats.in_flight++;
    stats.max_in_flight = Math.max(stats.max_in_flight, stats.in_flight);
    const ms = Number(q.get('ms') || 20);
    const now = Date.now();
    let hold = 0;
    if (now >= stallFrom && now < stallUntil) {
      hold = stallUntil - now;
      stats.held_by_stall++;
    }
    return void setTimeout(() => done(res, { held_ms: hold, work_ms: ms }), hold + ms);
  }

  if (url.pathname === '/queue') {
    stats.received++;
    stats.in_flight++;
    stats.max_in_flight = Math.max(stats.max_in_flight, stats.in_flight);
    waiting.push({ res, t0: Date.now() });
    stats.max_queue = Math.max(stats.max_queue, waiting.length);
    return pump();
  }

  send(res, 404, { error: 'not found' });
});

server.keepAliveTimeout = 60000;
server.listen(PORT, '0.0.0.0', () => console.log(`delay server listening on :${PORT}`));
