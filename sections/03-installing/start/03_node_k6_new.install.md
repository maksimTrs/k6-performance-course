# Node.js and a new k6 project (`k6 new`)

Sources: https://github.com/nodesource/distributions (setup script), https://nodejs.org (LTS on 2026-11-18 is
Node 26 "Lithium", v26.13.1), `k6 new --help` on k6 v2.4.0.

## intro
k6 does not use Node.js to run tests. We install Node for the things around the test: the type definitions for the editor, the TypeScript checker, and later a bundler and reporting tools. Then we let k6 create a first script for us.

## cmd: brew install node
On macOS, Homebrew installs the current Node.js with npm.
<!-- macOS. NOT RUN. Formula node 26.13.1. -->

## cmd: winget install -e --id OpenJS.NodeJS.LTS
On Windows, winget installs the long-term-support release; open a new terminal afterwards.
<!-- Windows. NOT RUN. Package id exists, 26.13.1. -->

## cmd: curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
On Ubuntu, the version in the standard repository is old, so we add the NodeSource repository for the current LTS release.
<!-- Linux. RUN in ubuntu:24.04, exit 0. -->

## cmd: sudo apt-get install -y nodejs
Install Node.js; npm comes with it.
<!-- Linux. RUN, exit 0. Installed nodejs 26.13.1. -->

## cmd: node --version && npm --version
Check both.
<!-- RUN. Output: v26.13.1 and 11.20.0 -->

## cmd: mkdir k6-first-project && cd k6-first-project
Make an empty folder for a new project.
<!-- RUN, exit 0. -->

## cmd: npm init --yes
Create a package.json, the file that lists what the project needs.
<!-- RUN, exit 0. -->

## cmd: npm install --save-dev @types/k6 typescript
Install the k6 types and the TypeScript checker as development tools; nothing here is used while a test runs.
<!-- RUN, exit 0. @types/k6 2.3.1, typescript 7.0.2. -->

## cmd: k6 new script.js
Ask k6 to write a starter script.
<!-- RUN. Output: New script created: script.js (minimal template). -->

## cmd: cat script.js
Read it before you run it: 10 users for 30 seconds against quickpizza.grafana.com, which is a public site that we do not own.
<!-- RUN. The generated script calls http.get('https://quickpizza.grafana.com') with vus: 10, duration: '30s'. -->

## cmd: sed -i 's#https://quickpizza.grafana.com#http://localhost:3333#' script.js
Point it at our own local QuickPizza instead; this course never sends load to a public address.
<!-- Linux. RUN (against port 3344 on the shared box), exit 0. On macOS the flag is: sed -i '' 's#...#...#' script.js (NOT RUN). On Windows change the line in the editor. -->

## cmd: k6 run --vus 1 --duration 3s script.js
Run it small first: one user for three seconds.
<!-- RUN. 3 iterations, check "status is 200" 100 %, exit 0. -->

## cmd: k6 new --template protocol protocol.js
There are three templates, minimal, protocol and browser; protocol is a fuller example with stages, thresholds and a setup function.
<!-- RUN. Output: New script created: protocol.js (protocol template). It reads BASE_URL from the environment and defaults to the public site, so run it only as: k6 run -e BASE_URL=http://localhost:3333 protocol.js -->

## cmd: cp ../sections/03-installing/final/03_tsconfig.json tsconfig.json
Copy the course's TypeScript settings into the project; they tell the checker about the k6 types.
<!-- RUN (file copied into the container). Adjust the path to where the course repository is on your machine. -->

## cmd: npx tsc --noEmit
Check the whole project for type errors without producing any files; no output means no errors.
<!-- RUN. Exit 0 with script.js, protocol.js, 08_first_test.js and 10_typescript.ts in the folder. With a typo planted in options ("durration") it reports TS2561 and exits 1, while k6 run only prints a warning and still runs. -->

## outro
You have a project folder with types, a checker, and a script that k6 wrote for you. Remember the lesson inside the lesson: read a generated script before you run it, and check where it sends its load.
