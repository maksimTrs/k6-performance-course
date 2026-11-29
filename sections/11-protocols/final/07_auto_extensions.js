// Automatic extension loading: k6/x/... with no build
// Run:    k6 run 07_auto_extensions.js
// Look:   k6 deps 07_auto_extensions.js        (what does this script need?)
//         k6 x explore                          (what can be loaded automatically?)
//         K6_AUTO_EXTENSION_RESOLUTION=false k6 run 07_auto_extensions.js   (see it fail)

// ---
// A pragma pins the version. Without it you get the latest version,
// and "latest" on your laptop today is not "latest" in CI next month.
// It is a string, the same idea as "use strict", and like "use strict"
// it must come BEFORE the imports or k6 does not see it.
// `k6 deps` prints the constraint, so a pipeline can show what a run used.
'use k6 with k6/x/faker >= 0.4.0';

// --- keep
// Already in the start file. Not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
// ---
// One line. No xk6, no Go, no build step.
// When k6 starts it reads the imports. For a k6/x/ module it does not have,
// it asks Grafana's build service for a k6 binary that contains it,
// downloads it into ~/.cache/k6 and runs your script with THAT binary.
// The first run needs internet access. Later runs use the cache.
// Only extensions in the registry work this way: run `k6 x explore` to list them.
import faker from 'k6/x/faker';

// --- keep
// Already in the start file. Not typed on camera.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export const options = {
  vus: 2,
  iterations: 6,
  thresholds: { checks: ['rate==1'] },
};

// ---
// Why use an extension for fake data when a JS library exists?
// A JS faker library is megabytes of script that every virtual user loads
// into its own memory. The extension is compiled Go, loaded once.
// For the same reason, extensions are the answer when a script is slow
// because of heavy JavaScript: move the work out of the script.
export default function () {
  const user = {
    username: `${faker.internet.username()}_${__VU}_${__ITER}`.slice(0, 32),
    password: faker.internet.password(true, true, true, false, false, 12),
  };

  // ---
  // The rest is an ordinary test: register a QuickPizza user with the fake data.
  // Realistic values find bugs that "user1, user2" never will:
  // long names, apostrophes, unicode.
  const res = http.post(`${BASE_URL}/api/users`, JSON.stringify(user), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(res, {
    'user created': (r) => r.status === 201,
    'server kept the name': (r) => r.json('username') === user.username,
  });
}

// ---
// setup runs once. It only prints a sample, to show the module is really there.
// Remember what ran this: NOT the k6 in /usr/bin, but a downloaded binary
// in ~/.cache/k6. When a colleague's run behaves differently from yours,
// compare `k6 deps` and the extension versions first.
export function setup() {
  console.log(`a sample of fake data: ${faker.person.name()}, ${faker.address.city()}`);
}
