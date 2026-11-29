# Section 3: Installing everything

Nine lessons: five installs, one install + tour, one demo, two code lessons. Run commands assume you are in
`sections/03-installing/final/` with QuickPizza on `http://localhost:3333`.

Linux install commands were run in a fresh `ubuntu:24.04` container on the build box (all exit 0, log in
`RUNLOG.md`). macOS and Windows commands come from the official documentation and package indexes and are
marked NOT RUN inside each file.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 3.1 | Installing k6 on macOS, Windows, Linux, Docker | install | `final/01_install_k6.install.md` | the `## cmd:` steps; ends with `k6 version` | `k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64)`; the Docker image printing the same version |
| 3.2 | Node.js and a new k6 project (`k6 new`) | install | `final/03_node_k6_new.install.md` (+ `03_tsconfig.json`) | the `## cmd:` steps | `v26.13.1`; `New script created: script.js (minimal template).`; the public URL inside it; a clean `npx tsc --noEmit` |
| 3.3 | VS Code setup: k6 types, autocomplete, snippets | install | `final/02_vscode_k6_types.install.md` (+ `02_k6.code-snippets`, `03_editor_demo.js` = the snippet expanded on screen) | the `## cmd:` steps | `Extension 'k6.k6' v0.6.0 was successfully installed.`; then `http.` completing in the editor |
| 3.4 | Docker Desktop and Git | install | `final/04_docker_git.install.md` | the `## cmd:` steps | `Docker version 29.10.0`, `Docker Compose version v5.8.0`, `Hello from Docker!`, `git version 2.43.0` |
| 3.5 | Java 21 and Python 3 | install | `final/05_java_python.install.md` | the `## cmd:` steps | `openjdk version "21.0.13.0.3"`, `Python 3.12.3`, `pip 24.0` |
| 3.6 | Running QuickPizza locally and touring it | install + demo | `final/06_run_quickpizza.install.md` | `docker run -d --name quickpizza -p 3333:3333 ghcr.io/grafana/quickpizza-local:latest` | `HTTP/1.1 200 OK` from `/ready`, the web page, one JSON log line per click |
| 3.7 | Reading the API contract (OpenAPI) and trying it in Postman | demo | `final/07_explore_api.sh` (+ `07_quickpizza.postman_collection.json`, `apps/quickpizza/quickpizza-openapi.yaml`) | `bash 07_explore_api.sh` | `200` for quotes, `401 {"error":"authentication failed"}` without a token, `200` with it, a pizza, a new user's token |
| 3.8 | Your first test: one request, one run | code | `final/08_first_test.js` | `k6 run 08_first_test.js` then `k6 run --vus 5 --duration 10s 08_first_test.js` | `status 200, took 1.1 ms`; 1 iteration, then about 50 iterations |
| 3.9 | Reading the end-of-test summary line by line | code | `final/09_reading_summary.js` (+ `09_summary_annotated.md`) | `k6 run 09_reading_summary.js` and `k6 run --summary-mode full 09_reading_summary.js` | a green threshold next to 50 % failed checks and `http_req_failed 50.00%` (on purpose) |

## Notes for the recording

- 3.1: one lesson covers four systems. On camera run the block for the recording machine and show the other
  three as text. The file keeps them in one place because the outline has one lesson.
- Order (outline_v2): Node (3.2) comes before VS Code (3.3), so the types are installed when the editor lesson starts.
  File names keep their old numbers (02_ = VS Code, 03_ = Node).
- Install lessons are recorded in a fresh ubuntu:24.04 container built by `fresh_ubuntu.sh` (user with sudo,
  `--network host`, final/ mounted at /course).
- 3.2: `k6 new` writes a script aimed at `https://quickpizza.grafana.com` with 10 VUs for 30 s. The lesson
  changes the URL before running. Do not run the generated file as it is.
- 3.6: `open http://localhost:3333` is macOS; `xdg-open` on Linux, `start` on Windows.
- 3.7: Postman itself is a GUI and was not driven by the build agent. The collection was run with newman:
  9 requests, 13 assertions, 0 failed. Import the same file in Postman on camera.
- 3.8 is shorter than the 25-line guide (10 typed lines). It is the first script; padding it would hurt.
- 3.9 sends one request without a token on purpose, so the summary shows a failure.

## Support files

| File | Used by | What |
|---|---|---|
| `final/02_k6.code-snippets` | 3.2 | four VS Code snippets: `k6script`, `k6check`, `k6thresholds`, `k6stages` |
| `final/03_tsconfig.json` | 3.3, 4.10 | TypeScript settings for a k6 project: k6 types on, strict for `.ts`, `.js` files not type-checked |
| `final/07_quickpizza.postman_collection.json` | 3.7 | nine requests with tests; variables `baseUrl`, `token` |
| `final/09_summary_annotated.md` | 3.9 | the real summary output with every line explained |

## Assignment

None in the outline for this section. `assignments/brief.md` is a short optional setup check.
