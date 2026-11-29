// VS Code setup: the file the editor lesson writes on screen.
// It is the "k6script" snippet (02_k6.code-snippets) expanded with its default values:
// type k6script in an empty .js file of a project that has @types/k6 installed, then press Tab.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export const options = {
  vus: 1,
  duration: '10s',
};

export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`);
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}
