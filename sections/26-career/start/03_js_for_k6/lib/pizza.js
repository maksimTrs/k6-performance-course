// A local module used by 06_modules.js.
// Everything a file wants to share must be exported; the rest stays private.

// --- keep
// Shared by 06_modules.js: imports and helpers, not typed on camera.
import http from 'k6/http';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

const authHeaders = (token) => ({
  'Content-Type': 'application/json',
  Authorization: `Token ${token}`,
});

// A named export: imported with braces, by this exact name.
export function recommend(token, restrictions = {}) {
  const body = JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false, ...restrictions });
  return http.post(`${BASE_URL}/api/pizza`, body, { headers: authHeaders(token) });
}

// The default export: one per file, imported without braces under any name.
export default function quotes() {
  return http.get(`${BASE_URL}/api/quotes`);
}
