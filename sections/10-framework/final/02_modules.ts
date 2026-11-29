// Modules: local, remote (jslib), and why not npm directly
// Run:   k6 run 02_modules.ts
// Look:  k6 deps 02_modules.ts       (lists every module this script pulls in)

// ---
// Kind 1: built-in modules. They start with "k6" and are part of the binary.
// Nothing is downloaded and there is no version to manage.
import http from 'k6/http';
import { check } from 'k6';

// ---
// Kind 2: LOCAL modules, your own files. The path is relative to THIS file
// and must include the extension. This is where a framework lives.
// k6 reads a module once per virtual user, in the init stage.
import { baseUrl } from '../../../framework/config/environments.ts';
import type { Pizza } from '../../../framework/types/quickpizza.ts';

// ---
// Kind 3: REMOTE modules, imported by URL. k6 downloads the file when the test starts.
// jslib.k6.io is Grafana's library of helpers written FOR k6.
// Always put the version in the URL (1.4.0). Without a pinned version
// your test can change behaviour on a day when nobody touched it.
// The catch: the machine that runs the test needs internet access.
// In a locked-down CI, download the file once and import it as a local module.
import { randomIntBetween, randomItem, uuidv4 } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

// ---
// Kind 4 does NOT work: an npm package by its bare name.
//     import { z } from 'zod';
// k6 is not Node.js. There is no node_modules lookup and no require().
// Uncomment the line, USE z somewhere, and k6 stops in the init stage with:
//   The moduleSpecifier "zod" couldn't be recognised as something k6 supports.
// (An import you never use is silently removed with the types, so you see no error.)
// The fix is not "install it". The fix is to BUNDLE it into one file first.
// That gets its own lesson: bundling.

// --- keep
// Already in the start file. Not typed on camera.
export const options = { vus: 1, iterations: 3, thresholds: { checks: ['rate==1'] } };

// ---
// All three working kinds used together: the built-in http module,
// the URL from our local config module, and jslib for random values.
// The token is any 16 characters; QuickPizza accepts it for reading pizzas.
export default function (): void {
  const requestId = uuidv4();
  const toppings = randomIntBetween(2, 5);
  const tool = randomItem(['Knife', 'Pizza cutter', 'Scissors']);

  const res = http.post(
    `${baseUrl('quickpizza')}/api/pizza`,
    JSON.stringify({ maxNumberOfToppings: toppings, minNumberOfToppings: 2, excludedTools: [tool] }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Token abcdef0123456789',
        'X-Request-Id': requestId,
      },
    },
  );

  // ---
  // `import type` above brought in only a TYPE. It costs nothing at run time:
  // k6 removes it before the script starts. Here it tells the editor what
  // is inside the answer.
  const pizza = res.json('pizza') as unknown as Pizza;
  check(pizza, {
    'not more toppings than asked': (p) => p.ingredients.length <= toppings + 3,
    'excluded tool was respected': (p) => p.tool !== tool,
  });
}
