// Assignment 9.1: writes users-1000.csv into the current folder, using k6 as the generator.
// Run: k6 run make_users_csv.js            (ROWS and RUN_ID can be set with -e)
const ROWS = Number(__ENV.ROWS || 1000);
// A run id in the name keeps the users new on every generation. Base 36 keeps it short.
const RUN_ID = __ENV.RUN_ID || Date.now().toString(36);

export const options = { vus: 1, iterations: 1 };

export default function () {}

// handleSummary can write files: a key that is a path becomes a file with that content.
export function handleSummary() {
  const lines = ['username,password'];
  for (let i = 1; i <= ROWS; i++) {
    const n = String(i).padStart(4, '0');
    lines.push(`load_${RUN_ID}_${n},Pw-${RUN_ID}-${n}!`);
  }
  return {
    'users-1000.csv': lines.join('\n') + '\n',
    stdout: `wrote users-1000.csv: ${ROWS} users, run id ${RUN_ID}\n`,
  };
}
