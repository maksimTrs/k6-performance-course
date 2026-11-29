// data generator. Writes data/big-users.json (git-ignored) with k6 itself,
// so you need no other tool.
// Run: k6 run -e ROWS=100000 make_big_users_json.js

// --- keep
// handleSummary runs once at the end of a test. Whatever it returns is written out:
// a key that is a file path becomes a file. We use it as a file writer.
const ROWS = Number(__ENV.ROWS || 100000);

export const options = { vus: 1, iterations: 1 };

export default function () {}

export function handleSummary() {
  const users = [];
  for (let i = 1; i <= ROWS; i++) {
    users.push({
      id: i,
      username: `bulk_user_${String(i).padStart(6, '0')}`,
      password: `Pw-${((i * 2654435761) % 4294967296).toString(36)}`,
      email: `bulk_user_${i}@example.test`,
      city: ['Lisbon', 'Austin', 'Pune', 'Osaka', 'Lagos'][i % 5],
      favouriteTopping: ['basil', 'mushrooms', 'olives', 'peppers'][i % 4],
    });
  }
  const text = JSON.stringify(users);
  return {
    'data/big-users.json': text,
    stdout: `wrote data/big-users.json: ${ROWS} users, ${(text.length / 1024 / 1024).toFixed(1)} MB\n`,
  };
}
