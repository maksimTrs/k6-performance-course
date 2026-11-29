# Section 3: run log

Build box: Ubuntu 24.04, 16 vCPU, Docker 29.10.0, k6 v2.4.0. Date: 2026-11-18. Real commands and real output.

k6 runs in this log used `BASE_URL=http://localhost:3344`, a private QuickPizza copy on the box, because the shared
instance on 3333 was being loaded by other work at the time. Lesson 3.8 has the address written in the file and ran
against 3333. Lines are cut at 190 characters.

## Install proof: every Linux command of lessons 3.1 to 3.5 in a fresh container

```
$ docker run --rm --network host -v $PWD/steps.sh:/steps.sh:ro ubuntu:24.04 bash /steps.sh
```

`steps.sh` (saved here as `install_proof_steps.sh`) runs each command, prints the last lines of its output and its exit code. Harness-only settings:
`DEBIAN_FRONTEND=noninteractive`, and `sudo` installed first (a desktop Ubuntu has it). Every step exited 0
except one, explained below. `--network host` let the `k6 run` step reach QuickPizza on the box.

```

===== base: Ubuntu 24.04.5 LTS x86_64 =====

===== 3.1 k6 =====
$ sudo apt-get update
  Hit:3 http://archive.ubuntu.com/ubuntu noble-updates InRelease
  Hit:4 http://archive.ubuntu.com/ubuntu noble-backports InRelease
  Reading package lists...
  [exit 0, 2 s]
$ sudo apt-get install -y curl gpg
  Setting up dirmngr (2.4.4-2ubuntu17.6) ...
  Setting up curl (8.5.0-2ubuntu10.16) ...
  Processing triggers for libc-bin (2.39-0ubuntu8.9) ...
  [exit 0, 11 s]
$ curl -fsSL https://dl.k6.io/key.gpg | sudo gpg --dearmor -o /usr/share/keyrings/k6-archive-keyring.gpg
  [exit 0, 0 s]
$ echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
  deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main
  [exit 0, 0 s]
$ sudo apt-get update
  Hit:6 http://archive.ubuntu.com/ubuntu noble-backports InRelease
  Fetched 12.9 kB in 1s (10.3 kB/s)
  Reading package lists...
  [exit 0, 2 s]
$ sudo apt-get install -y k6
  Preparing to unpack .../archives/k6_2.4.0_amd64.deb ...
  Unpacking k6 (2.4.0) ...
  Setting up k6 (2.4.0) ...
  [exit 0, 3 s]
$ k6 version
  k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64)
  [exit 0, 0 s]

===== 3.3 Node + k6 new =====
$ curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
  2026-11-18 19:06:57 - To install Node.js, run: apt install nodejs -y
  2026-11-18 19:06:57 - You can use N|solid Runtime as a node.js alternative
  2026-11-18 19:06:57 - To install N|solid Runtime, run: apt install nsolid -y
  [exit 0, 5 s]
$ sudo apt-get install -y nodejs
  running python post-rtupdate hooks for python3.12...
  Setting up nodejs (26.13.1-1nodesource1) ...
  Processing triggers for libc-bin (2.39-0ubuntu8.9) ...
  [exit 0, 7 s]
$ node --version && npm --version
  v26.13.1
  11.20.0
  [exit 0, 0 s]
$ mkdir -p ~/k6-first-project && cd ~/k6-first-project && npm init --yes
    "type": "commonjs"
  }
  [exit 0, 0 s]
$ cd ~/k6-first-project && npm install --save-dev @types/k6
  added 1 package, and audited 2 packages in 350ms
  found 0 vulnerabilities
  [exit 0, 0 s]
$ cd ~/k6-first-project && k6 new script.js && cat script.js
  New script created: script.js (minimal template).
  import http from 'k6/http';
  import { sleep, check } from 'k6';
  export const options = {
    vus: 10,
    duration: '30s',
  };
  export default function() {
    let res = http.get('https://quickpizza.grafana.com');
    check(res, { "status is 200": (res) => res.status === 200 });
    sleep(1);
  }
  [exit 0, 0 s]
$ cd ~/k6-first-project && grep -n quickpizza script.js
  10:  let res = http.get('https://quickpizza.grafana.com');
  [exit 0, 0 s]
$ cd ~/k6-first-project && sed -i "s#https://quickpizza.grafana.com#http://localhost:3344#g" script.js && grep -n localhost script.js
  10:  let res = http.get('http://localhost:3344');
  [exit 0, 0 s]
$ cd ~/k6-first-project && k6 run --no-usage-report --vus 1 --duration 3s script.js
      http_req_duration..............: avg=1.59ms min=544.86µs med=716.18µs max=3.52ms p(90)=2.96ms p(95)=3.24ms
        { expected_response:true }...: avg=1.59ms min=544.86µs med=716.18µs max=3.52ms p(90)=2.96ms p(95)=3.24ms
      http_req_failed................: 0.00%  0 out of 3
      http_reqs......................: 3      0.997544/s
      EXECUTION
      iteration_duration.............: avg=1s     min=1s       med=1s       max=1s     p(90)=1s     p(95)=1s
      iterations.....................: 3      0.997544/s
      vus............................: 1      min=1      max=1
      vus_max........................: 1      min=1      max=1
      NETWORK
      data_received..................: 8.1 kB 2.7 kB/s
      data_sent......................: 210 B  70 B/s
  running (03.0s), 0/1 VUs, 3 complete and 0 interrupted iterations
  default ✓ [ 100% ] 1 VUs  3s
  [exit 0, 4 s]
$ cd ~/k6-first-project && k6 new --template protocol protocol.js && head -40 protocol.js
        'Content-Type': 'application/json',
        'Authorization': 'token abcdef0123456789',
      },
  [exit 0, 0 s]
$ cd ~/k6-first-project && npm install --save-dev typescript && npx tsc --version
  added 2 packages, and audited 4 packages in 993ms
  found 0 vulnerabilities
  Version 7.0.2
  [exit 0, 1 s]
$ cd ~/k6-first-project && printf "%s\n" "{" "  \"compilerOptions\": {" "    \"target\": \"es2020\"," "    \"module\": \"esnext\"," "    \"moduleResolution\": \"bundler\"," "    \"allowJs\": true," "    \"checkJs\": true," "    \"noEmit\": true," "    \"strict\": true," "    \"skipLibCheck\": true," "    \"types\": [\"k6\"]" "  }," "  \"include\": [\"*.js\", \"*.ts\"]" "}" > tsconfig.json && cat t
    },
    "include": ["*.js", "*.ts"]
  }
  [exit 0, 0 s]
$ cd ~/k6-first-project && npx tsc --noEmit
  protocol.js(44,15): error TS2531: Object is possibly 'null'.
  protocol.js(44,26): error TS2339: Property 'pizza' does not exist on type 'string | number | boolean | JSONArray | JSONObject'.
    Property 'pizza' does not exist on type 'string'.
  protocol.js(44,46): error TS2531: Object is possibly 'null'.
  protocol.js(44,57): error TS2339: Property 'pizza' does not exist on type 'string | number | boolean | JSONArray | JSONObject'.
    Property 'pizza' does not exist on type 'string'.
  [exit 1, 0 s]

===== 3.2 VS Code =====
$ sudo apt-get install -y wget gpg apt-transport-https
  Preparing to unpack .../wget_1.21.4-1ubuntu4.5_amd64.deb ...
  Unpacking wget (1.21.4-1ubuntu4.5) ...
  Setting up wget (1.21.4-1ubuntu4.5) ...
  [exit 0, 2 s]
$ wget -qO- https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor > /tmp/microsoft.gpg
  [exit 0, 0 s]
$ sudo install -D -o root -g root -m 644 /tmp/microsoft.gpg /usr/share/keyrings/microsoft.gpg
  [exit 0, 0 s]
$ echo "deb [arch=amd64,arm64,armhf signed-by=/usr/share/keyrings/microsoft.gpg] https://packages.microsoft.com/repos/code stable main" | sudo tee /etc/apt/sources.list.d/vscode.list
  deb [arch=amd64,arm64,armhf signed-by=/usr/share/keyrings/microsoft.gpg] https://packages.microsoft.com/repos/code stable main
  [exit 0, 0 s]
$ sudo apt-get update
  Hit:10 http://archive.ubuntu.com/ubuntu noble-backports InRelease
  Fetched 97.0 kB in 0s (198 kB/s)
  Reading package lists...
  [exit 0, 1 s]
$ sudo apt-get install -y code
  Setting up libnet-dbus-perl (1.2.0-2build3) ...
  Processing triggers for libc-bin (2.39-0ubuntu8.9) ...
  Processing triggers for libgdk-pixbuf-2.0-0:amd64 (2.42.10+dfsg-3ubuntu3.3) ...
  [exit 0, 53 s]
$ code --version --no-sandbox --user-data-dir /tmp/vsc
  1.147.0
  8a14f0cc1b08d531eb83255ea3764ae22aa932b5
  x64
  [exit 0, 0 s]
$ code --install-extension k6.k6 --no-sandbox --user-data-dir /tmp/vsc
  (Use `code --trace-deprecation ...` to show where the warning was created)
  Installing extension 'k6.k6'...
  Extension 'k6.k6' v0.6.0 was successfully installed.
  [exit 0, 4 s]
$ code --list-extensions --show-versions --no-sandbox --user-data-dir /tmp/vsc
  k6.k6@0.6.0
  [exit 0, 0 s]

===== 3.4 Docker + Git =====
$ sudo apt-get install -y ca-certificates curl
  ca-certificates is already the newest version (20260816ubuntu0.24.04.2).
  curl is already the newest version (8.5.0-2ubuntu10.16).
  0 upgraded, 0 newly installed, 0 to remove and 2 not upgraded.
  [exit 0, 1 s]
$ sudo install -m 0755 -d /etc/apt/keyrings
  [exit 0, 0 s]
$ sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  [exit 0, 0 s]
$ sudo chmod a+r /etc/apt/keyrings/docker.asc
  [exit 0, 0 s]
$ printf "Types: deb\nURIs: https://download.docker.com/linux/ubuntu\nSuites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")\nComponents: stable\nArchitectures: $(dpkg --print-architecture)\nSigned-By: /etc/apt/keyrings/docker.asc\n" | sudo tee /etc/apt/sources.list.d/docker.sources
  Components: stable
  Architectures: amd64
  Signed-By: /etc/apt/keyrings/docker.asc
  [exit 0, 0 s]
$ sudo apt-get update
  Hit:9 http://archive.ubuntu.com/ubuntu noble-backports InRelease
  Fetched 139 kB in 0s (336 kB/s)
  Reading package lists...
  [exit 0, 2 s]
$ sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  Created symlink /etc/systemd/system/multi-user.target.wants/docker.service → /usr/lib/systemd/system/docker.service.
  Created symlink /etc/systemd/system/sockets.target.wants/docker.socket → /usr/lib/systemd/system/docker.socket.
  Processing triggers for libc-bin (2.39-0ubuntu8.9) ...
  [exit 0, 19 s]
$ docker --version && docker compose version
  Docker version 29.10.0, build fdd4b8e
  Docker Compose version v5.8.0
  [exit 0, 0 s]
$ sudo apt-get install -y git
  git is already the newest version (1:2.43.0-1ubuntu7.4).
  git set to manually installed.
  0 upgraded, 0 newly installed, 0 to remove and 2 not upgraded.
  [exit 0, 1 s]
$ git --version
  git version 2.43.0
  [exit 0, 0 s]

===== 3.5 Java 21 + Python 3 =====
$ sudo apt-get install -y openjdk-21-jdk
  update-alternatives: using /usr/lib/jvm/java-21-openjdk-amd64/bin/jhsdb to provide /usr/bin/jhsdb (jhsdb) in auto mode
  Setting up openjdk-21-jdk:amd64 (21.0.13.0.3+1-1~24.04.1) ...
  update-alternatives: using /usr/lib/jvm/java-21-openjdk-amd64/bin/jconsole to provide /usr/bin/jconsole (jconsole) in auto mode
  [exit 0, 7 s]
$ java -version && javac -version
  OpenJDK Runtime Environment (build 21.0.13.0.3+1-1-24.04.1-Ubuntu)
  OpenJDK 64-Bit Server VM (build 21.0.13.0.3+1-1-24.04.1-Ubuntu, mixed mode, sharing)
  javac 21.0.13.0.3
  [exit 0, 0 s]
$ sudo apt-get install -y python3 python3-venv python3-pip
  Setting up libheif-plugin-aomdec:amd64 (1.17.6-1ubuntu4.9) ...
  Setting up libheif-plugin-aomenc:amd64 (1.17.6-1ubuntu4.9) ...
  Processing triggers for libc-bin (2.39-0ubuntu8.12) ...
  [exit 0, 16 s]
$ python3 --version
  Python 3.12.3
  [exit 0, 0 s]
$ python3 -m venv ~/k6-first-project/.venv && ~/k6-first-project/.venv/bin/pip --version
  pip 24.0 from /root/k6-first-project/.venv/lib/python3.12/site-packages/pip (python 3.12)
  [exit 0, 4 s]

===== ALL STEPS DONE =====
```

The one non-zero exit: `npx tsc --noEmit` with a first tsconfig that had `"checkJs": true`. It reported type
errors in `protocol.js`, the file `k6 new --template protocol` generates (`res.json().pizza` is loosely typed).
The course tsconfig (`final/03_tsconfig.json`) therefore sets `"checkJs": false`: `.ts` files are checked
strictly, `.js` files get autocomplete without errors. Second container run with that file:

```
$ npm init --yes >/dev/null && npm install --save-dev @types/k6 typescript
  added 3 packages, and audited 4 packages in 1s
  found 0 vulnerabilities
  [exit 0]
$ k6 new script.js && k6 new --template protocol protocol.js
  New script created: script.js (minimal template).
  New script created: protocol.js (protocol template).
  [exit 0]
$ cp /course/03_tsconfig.json tsconfig.json && cp /course/08_first_test.js /course/10_typescript.ts . && ls
  node_modules
  package-lock.json
  package.json
  protocol.js
  script.js
  tsconfig.json
  [exit 0]
$ npx tsc --noEmit && echo TYPECHECK_OK
  TYPECHECK_OK
  [exit 0]
$ sed -i "s/duration: .5s./durration: \"5s\"/" 10_typescript.ts && npx tsc --noEmit
  10_typescript.ts(20,3): error TS2561: Object literal may only specify known properties, but 'durration' does not exist in type 'Options'. Did you mean to write 'duration'
  [exit 1]
$ k6 run --no-usage-report --once 10_typescript.ts 2>&1 | grep -E "error|iterations\."
  time="2026-11-18T19:09:51Z" level=warning msg="There were unknown fields in the options exported in the script" error="json: unknown field \"durration\""
      iterations.....................: 1     0.969262/s
  [exit 0]
```

## Docker commands that need a Docker daemon (run on the box itself)

```
$ docker run --rm grafana/k6 version
k6 v2.4.0 (commit/dd9395906d, go1.27.3, linux/amd64)
$ docker run --rm -i --network host grafana/k6 run --no-usage-report - < 08_first_test.js
level=info msg="status 200, took 1.1 ms" source=console
    http_reqs......................: 1     0.997063/s
    iterations.....................: 1     0.997063/s
$ docker run --rm --network host -v $PWD:/scripts grafana/k6 run --no-usage-report --vus 2 --duration 3s /scripts/08_first_test.js
    http_reqs......................: 6      1.993669/s
    iterations.....................: 6      1.993669/s
$ docker run --rm hello-world | sed -n 2,3p
Hello from Docker!
This message shows that your installation appears to be working correctly.
$ docker image ls grafana/k6 --format '{{.Repository}}:{{.Tag}} {{.Size}}'
grafana/k6:latest 111MB
grafana/k6:2.4.0 111MB
```

## Lesson 3.6: QuickPizza

```
$ docker run -d --name quickpizza --restart unless-stopped -p 3333:3333 ghcr.io/grafana/quickpizza-local:latest
a9221c84fb3fd5b52fb96be3707d7baca666bada9e4a45b0b560ed89d776f00e
$ curl -i http://localhost:3333/ready
HTTP/1.1 200 OK
Vary: Origin
Date: Wed, 18 Nov 2026 19:11:36 GMT
$ docker logs --tail 1 quickpizza
{"timestamp":"2026-11-18T19:11:36.318624837Z","level":"INFO","httpRequest":{"url":"http://localhost:3333/ready","method":"GET","path":"/ready"},"httpResponse":{"status":200,"bytes":0,"elapsed":0.006963}}
$ docker stats --no-stream a2-quickpizza        # an idle copy
NAME            CPU %     MEM USAGE / LIMIT     MEM %
a2-quickpizza   0.00%     15.32MiB / 61.77GiB   0.02%
$ docker restart a2-quickpizza && sleep 2 && curl -s -o /dev/null -w '%{http_code}\n' localhost:3344/ready
a2-quickpizza
200
```

## Not run

- Every macOS (`brew`) and Windows (`winget`) command. Package names and versions were checked against the
  Homebrew API and the `microsoft/winget-pkgs` repository on 2026-11-18: k6 2.4.0 (brew formula `k6`, winget
  `GrafanaLabs.k6`), casks `visual-studio-code` 1.147.0, `docker-desktop` 4.99.0, `temurin@21` 21.0.13;
  winget ids `Microsoft.VisualStudioCode`, `OpenJS.NodeJS.LTS` (26.13.1), `Docker.DockerDesktop`, `Git.Git`,
  `EclipseAdoptium.Temurin.21.JDK`, `Python.Python.3.13`.
- `sudo usermod -aG docker $USER` (the container runs as root).
- `sudo snap install --classic code` (snap does not run in a container).
- The VS Code UI (autocomplete, snippets) and the Postman UI. The extension install and the collection run
  were done from the command line.
- `host.docker.internal` for Docker Desktop on macOS and Windows.

## Lessons 3.7 to 3.9

### 3.7 curl tour of the API

```
$ bash 07_explore_api.sh
== GET /api/quotes (public)
{"quotes":["\"Pizza makes anything possible...\" - Ernest Hemingway","\"Anyone who says that money cannot buy happiness has clearly never spent their money on pizza.\" - Oscar Wilde","\"Pizz
-> HTTP 200 in 0.001197s
== GET /api/doughs, no token
{"error":"authentication failed"}
-> HTTP 401 in 0.000725s
== GET /api/doughs, with token
{"doughs":[{"ID":1,"name":"Thin","caloriesPerSlice":100},{"ID":2,"name":"Thick","caloriesPerSlice":200},{"ID":3,"name":"Stuffed","caloriesPerSlice":300}]}
-> HTTP 200 in 0.000787s
== POST /api/pizza
{"pizza":{"id":118,"name":"A Hollow Pugliese","dough":{"ID":2,"name":"Thick","caloriesPerSlice":200},"ingredients":[{"ID":3,"name":"San Marzano tomatoes","caloriesPerSlice":50,"vegetarian":t
-> HTTP 200 in 0.094661s
== POST /api/users (register student1795029860)
{"id":106,"username":"student1795029860"}
-> HTTP 201 in 0.066643s
== POST /api/users/token/login
{"token":"JeGIgGzejiu1evjF"}
-> HTTP 200 in 0.059725s
== GET /api/ingredients/tomato
{"ingredients":[{"ID":3,"name":"San Marzano tomatoes","caloriesPerSlice":50,"vegetarian":true},{"ID":4,"name":"Bianco di Nizza tomatoes","caloriesPerSlice":50,"vegetarian":true},{"ID":5,"nam
-> HTTP 200 in 0.001685s
== GET /api/status/503
-> HTTP 503 in 0.001796s
== GET /api/delay/1
-> HTTP 200 in 1.001854s
exit code: 0
```

### 3.7 the Postman collection, run with newman

```
$ npx -y newman run 07_quickpizza.postman_collection.json --env-var baseUrl=http://localhost:3344
┌─────────────────────────┬──────────────────┬─────────────────
│                         │         executed │           failed │
├─────────────────────────┼──────────────────┼─────────────────
│              iterations │                1 │                0 │
├─────────────────────────┼──────────────────┼─────────────────
│                requests │                9 │                0 │
├─────────────────────────┼──────────────────┼─────────────────
│            test-scripts │                9 │                0 │
├─────────────────────────┼──────────────────┼─────────────────
│      prerequest-scripts │                0 │                0 │
├─────────────────────────┼──────────────────┼─────────────────
│              assertions │               13 │                0 │
├─────────────────────────┴──────────────────┴─────────────────
│ total run duration: 387ms                                     │
├──────────────────────────────────────────────────────────────
│ total data received: 4.17kB (approx)                          │
├──────────────────────────────────────────────────────────────
│ average response time: 24ms [min: 2ms, max: 63ms, s.d.: 26ms] │
└──────────────────────────────────────────────────────────────
exit code: 0
```

### 3.8 first test, 1 VU 1 iteration

```
$ k6 run 08_first_test.js
time="2026-11-18T19:24:23Z" level=info msg="status 200, took 2.6 ms" source=console
    http_req_failed................: 0.00% 0 out of 1
    http_reqs......................: 1     0.994511/s
    iterations.....................: 1     0.994511/s
exit code: 0
```

### 3.8 first test, 5 VUs for 10 s

```
$ k6 run --vus 5 --duration 10s --log-output=none 08_first_test.js
              * default: 5 looping VUs for 10s (gracefulStop: 30s)
    http_req_duration..............: avg=2.28ms min=495.3µs med=1.03ms max=16.5ms p(90)=4.77ms p(95)=11.42ms
    http_req_failed................: 0.00%  0 out of 50
    http_reqs......................: 50     4.964595/s
    iterations.....................: 50     4.964595/s
    vus............................: 5      min=5       max=5
    vus_max........................: 5      min=5       max=5
exit code: 0
```

### 3.9 summary, compact

```
$ k6 run -q --no-color 09_reading_summary.js
  █ THRESHOLDS 
    http_req_duration
    ✓ 'p(95)<500' p(95)=1.92ms
  █ TOTAL RESULTS 
    checks_total.......: 100    9.973888/s
    checks_succeeded...: 50.00% 50 out of 100
    checks_failed......: 50.00% 50 out of 100
    ✓ quotes: status 200
    ✗ doughs: status 200
      ↳  0% — ✓ 0 / ✗ 50
    HTTP
    http_req_duration..............: avg=956.89µs min=150.13µs med=581.73µs max=7.41ms p(90)=1.36ms p(95)=1.92ms
      { expected_response:true }...: avg=1.52ms   min=384.82µs med=919.72µs max=7.41ms p(90)=2.19ms p(95)=7.32ms
    http_req_failed................: 50.00% 50 out of 100
    http_reqs......................: 100    9.973888/s
    EXECUTION
    iteration_duration.............: avg=1s       min=1s       med=1s       max=1s     p(90)=1s     p(95)=1s    
    iterations.....................: 50     4.986944/s
    vus............................: 5      min=5         max=5
    vus_max........................: 5      min=5         max=5
    NETWORK
    data_received..................: 39 kB  3.9 kB/s
    data_sent......................: 8.0 kB 798 B/s
exit code: 0
```

### 3.9 summary, full mode (HTTP block)

```
$ k6 run -q --no-color --summary-mode full 09_reading_summary.js
    http_req_duration
    http_req_blocked...............: avg=30.12µs  min=880ns    med=3.06µs   max=658.35µs p(90)=5.73µs  p(95)=32.06µs 
    http_req_connecting............: avg=14.54µs  min=0s       med=0s       max=483.02µs p(90)=0s      p(95)=3.95µs  
    http_req_duration..............: avg=655.33µs min=101.88µs med=496.6µs  max=2.22ms   p(90)=1.38ms  p(95)=1.63ms  
    http_req_failed................: 50.00% 50 out of 100
    http_req_receiving.............: avg=47.61µs  min=9.62µs   med=33.87µs  max=430.49µs p(90)=77.89µs p(95)=142.58µs
    http_req_sending...............: avg=14.18µs  min=2.92µs   med=8.09µs   max=272.66µs p(90)=16.92µs p(95)=29.8µs  
    http_req_tls_handshaking.......: avg=0s       min=0s       med=0s       max=0s       p(90)=0s      p(95)=0s      
    http_req_waiting...............: avg=593.52µs min=81.49µs  med=436.56µs max=2.18ms   p(90)=1.28ms  p(95)=1.59ms  
    http_reqs......................: 100    9.976755/s
exit code: 0
```

## Setup check script

```
$ BASE_URL=http://localhost:3344 bash sections/03-installing/assignments/solution.sh
OK       k6               k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64)
OK       node             v20.20.2
OK       docker           Docker version 29.10.0, build fdd4b8e
OK       docker compose   Docker Compose version v5.7.2
OK       git              git version 2.43.0
OK       java             openjdk version "21.0.13.0.3" 2026-10-24
OK       python           Python 3.12.3
OK       quickpizza       http://localhost:3344/ready -> 200
READY for Section 4
exit code: 0
$ BASE_URL=http://localhost:9 bash sections/03-installing/assignments/solution.sh | tail -2
MISSING  quickpizza       http://localhost:9/ready -> 000 (see lesson 3.6)
NOT READY
```

## 2026-11-18 lane 2 additions

`final/03_editor_demo.js` (the k6script snippet expanded with its defaults, shown in the editor lesson):

```
$ k6 run -q --duration 2s 03_editor_demo.js
    checks_succeeded...: 100.00% 2 out of 2
    iterations.....................: 2      0.976372/s
```

`fresh_ubuntu.sh` (the throwaway Ubuntu machine for the install lessons), run on the lane 2 box:
`NAME=lane2-fresh WITH=k6 MARKER_DIR=/tmp/l2state bash fresh_ubuntu.sh` → ready in 48 s; inside it as `student`:
`sudo -n true` OK, `k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64)`, uid 1000, /course mounted.
