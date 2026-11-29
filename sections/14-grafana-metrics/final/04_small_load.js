// A 10-second load used by 04_deprecated_outputs.sh.
// Nothing to type here: the lesson is about the command line, not the script.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export const options = { vus: 3, duration: '10s' };

export default function () {
  http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'GET /api/quotes' } });
  http.get(`${BASE_URL}/api/names`, { tags: { name: 'GET /api/names' } });
  sleep(0.5);
}
