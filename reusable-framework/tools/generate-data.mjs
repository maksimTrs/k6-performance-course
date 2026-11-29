import { writeFileSync } from 'node:fs';
const size = Number(process.argv[2] ?? 100);
if (!Number.isSafeInteger(size) || size < 1 || size > 1000000) throw new Error('Size must be 1..1000000');
const records = Array.from({length:size},(_,i)=>({userId:`perf-user-${String(i+1).padStart(6,'0')}`,defaultSku:'sku-001'}));
writeFileSync(new URL('../data/commerce/users.json',import.meta.url),JSON.stringify(records,null,2)+'\n');
console.log(`Generated ${size} synthetic reusable users. Provision matching users in a real target separately.`);
