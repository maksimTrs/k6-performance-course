// A module of our own: a small QuickPizza helper used by 04_modules.js.
// Only what is exported can be imported by another file. The rest is private.
import http from 'k6/http';

// A named export: other files import it with braces, by this exact name.
export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// Private: not exported, so no other file can see or change it.
// This is QuickPizza's public demo token (its own examples print it).
const TOKEN = 'abcdef0123456789';

function jsonHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Token ${TOKEN}` };
}

// A named export: ask QuickPizza for a pizza that matches the restrictions.
export function recommendPizza(restrictions = {}) {
  return http.post(`${BASE_URL}/api/pizza`, JSON.stringify(restrictions), {
    headers: jsonHeaders(),
  });
}

// The default export: one per file, imported WITHOUT braces, under any name.
export default function getQuotes() {
  return http.get(`${BASE_URL}/api/quotes`);
}
