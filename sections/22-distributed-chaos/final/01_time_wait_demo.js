// TIME_WAIT demo: the same small load, run twice, with and without connection reuse.
// Run:
//   k6 run --quiet --no-connection-reuse 01_time_wait_demo.js; ss -Htan state time-wait | wc -l
//   (wait a minute for the sockets to clear)
//   k6 run --quiet 01_time_wait_demo.js; ss -Htan state time-wait | wc -l
import http from 'k6/http';

export const options = { vus: 20, duration: '10s' };

export default function () {
  http.get(`${__ENV.BASE_URL || 'http://localhost:3333'}/`);
}
