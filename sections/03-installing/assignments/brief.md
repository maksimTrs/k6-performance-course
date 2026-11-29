# Setup check (optional, 10 minutes)

The outline has no assignment for this section. This is a checklist to make sure your machine is ready for
the next section. Run each line; every one must print what the right column says.

| Command | Expected |
|---|---|
| `k6 version` | `k6 v2.4.0` or newer |
| `node --version` | `v20` or newer (the lesson installs v26) |
| `docker --version` | any current version |
| `docker compose version` | `v2` or newer |
| `git --version` | any current version |
| `java -version` | `21` |
| `python3 --version` (Windows: `python --version`) | `3.10` or newer |
| `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3333/ready` | `200` |
| `bash apps/quickpizza/smoke.sh` | `ALL PASS` |
| `k6 run --once sections/03-installing/final/08_first_test.js` | `status 200`, 1 iteration |

Or run them all at once: `bash sections/03-installing/assignments/solution.sh`

If `curl` to port 3333 fails: `docker ps` (is `quickpizza` there?), then the QuickPizza lesson.
