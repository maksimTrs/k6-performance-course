// Mistake 4  Hard-coded secrets and URLs (FLAWED on purpose).
// It runs and passes. That is the problem: nothing tells you the password is now in git.
//   k6 run m4_hardcoded_secrets_flawed.js
import http from 'k6/http';
import { check } from 'k6';

// ---
// The AI copied the password from the chat into the file.
// From the next commit on, everyone with read access to the repo has it, forever:
// deleting the line later does not delete it from history.
const USERNAME = 'default';
const PASSWORD = '12345678';

// ---
// The URL is fixed too, so the same script cannot run against staging.
// Somebody will "quickly edit" it, and one day the edit points at production.
const URL = 'http://localhost:3333/api/users/token/login';

export const options = { vus: 1, iterations: 1 };

// ---
// The log line prints the password in clear text. Logs are shipped to CI output
// and to Loki, where many more people can read them than the repo.
export default function () {
  console.log(`logging in as ${USERNAME} with ${PASSWORD}`);
  const res = http.post(URL, JSON.stringify({ username: USERNAME, password: PASSWORD }), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(res, { 'login 200': (r) => r.status === 200 });
}
