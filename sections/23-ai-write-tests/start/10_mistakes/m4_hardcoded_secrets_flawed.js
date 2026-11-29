// Mistake 4  Hard-coded secrets and URLs (FLAWED on purpose).
// It runs and passes. That is the problem: nothing tells you the password is now in git.
//   k6 run m4_hardcoded_secrets_flawed.js
import http from 'k6/http';
import { check } from 'k6';

// ---
// The AI copied the password from the chat into the file.
// From the next commit on, everyone with read access to the repo has it, forever:
// deleting the line later does not delete it from history.


// ---
// The URL is fixed too, so the same script cannot run against staging.
// Somebody will "quickly edit" it, and one day the edit points at production.


// ---
// The log line prints the password in clear text. Logs are shipped to CI output
// and to Loki, where many more people can read them than the repo.
