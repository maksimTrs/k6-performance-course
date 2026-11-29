// Writes data/slowshop/users.json: the SlowShop accounts this suite may use.
// SlowShop seeds user1 to user50000; we take a fixed, known slice.
// No password is written: it comes from the environment at run time.
import { writeFileSync } from 'node:fs';
const count = Number(process.argv[2] ?? 300);
if (!Number.isSafeInteger(count) || count < 1 || count > 50000) throw new Error('count must be 1..50000');
const users = Array.from({ length: count }, (_, i) => ({ email: `user${i + 1}@example.test` }));
writeFileSync(new URL('../data/slowshop/users.json', import.meta.url), JSON.stringify(users, null, 1) + '\n');
console.log(`wrote ${count} users to data/slowshop/users.json`);
