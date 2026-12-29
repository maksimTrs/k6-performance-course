# k6 Performance Testing course: code

All the code from the Udemy course on k6 performance testing: every script typed in the lessons, the two
practice apps, the observability stack, the CI pipelines, the Kubernetes setup and the capstone.

## How it is organised

Every lesson folder under `sections/` has two versions:

- `start/`: the code as it is at the start of the lesson. Open this one and type along.
- `final/`: the finished code at the end of the lesson. Compare with it when you get stuck.

Many sections also have `LESSONS.md` (which file goes with which lesson) and `RUNLOG.md` (the commands we ran
and the output we got, so you can check yours).

| Folder | What is in it |
|---|---|
| `sections/` | One folder per course section (01 to 29), each with `start/` and `final/` |
| `apps/quickpizza` | QuickPizza, the demo app used in the first half of the course |
| `apps/slowshop` | SlowShop, the app with real bottlenecks for the bottleneck, capacity and capstone sections |
| `stack/observability` | Prometheus, Grafana, Tempo and Loki in Docker Compose (Sections 14-16) |
| `framework/` | The TypeScript k6 framework built in Section 10 |
| `reusable-framework/` | The production framework from Section 29, standalone, with its architecture, data, extending and observability docs |
| `assignments/` | All 20 assignments with their instructions and worked solutions |
| `ci/` | GitHub Actions and Jenkins pipelines (Sections 18-21) |
| `k8s/` | kind cluster, k6 operator, HPA and chaos experiments (Section 22) |
| `ai/` | Prompts, samples and checks for the AI sections (23, 24, 27) |
| `capstone/` | The capstone brief, SLOs, checklist and scripts |
| `box/` | What was installed on the machine used to record the course |

## What you need

- k6 v2.4.0 (exception: `reusable-framework/` is pinned to k6 1.8.2)
- Docker and Docker Compose (for the apps and the observability stack)
- Node.js 20+ (for the framework)
- kind, kubectl and Helm (only for Section 22)

## Quick start

```bash
cd apps/quickpizza && docker compose up -d      # QuickPizza on http://localhost:3333
cd ../../sections/04-script-basics/final
k6 run 04_get_requests.js
```

Secrets are never in this repository. Where a lesson needs one (a Grafana Cloud token, for example), copy the
`.env.example` next to it to `.env` and fill in your own value.
