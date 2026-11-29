# Which test, when: a decision table

Theory lesson. No script. This page is the slide and the hand-out.

## Start from the question, not from the test name

| The question you were asked | Test type | Load shape | Typical length | Script in this section |
|---|---|---|---|---|
| Does the script work? Is the system up at all? | Smoke | 1 to 5 users, flat | 30 s to 3 min | `01_smoke.js` |
| Do we meet our targets on a normal busy day? | Load | ramp up, hold at expected load, ramp down | 20 to 60 min | `02_load.js` |
| What happens above normal load? Does it recover? | Stress | staircase above expected load | 5 to 60 min (k6 guide) | `03_stress.js` |
| Do we survive a sudden jump? | Spike | very fast ramp to a high peak, fast drop, watch recovery | a few minutes (k6 guide) | `04_spike.js` |
| Where exactly is the limit? | Breakpoint | slow ramp with no planned top, abort on threshold | until it breaks | `05_breakpoint.js` |
| Is it still healthy after hours? | Soak | normal load, flat | 4 to 12 hours or more | `06_soak.js` |

## The order to run them in

1. **Smoke** first, always. Minutes. If it fails, nothing else is worth running.
2. **Load**. This is the baseline every other result is compared with.
3. **Stress** and **spike**, once the load test is green.
4. **Breakpoint**, to get a capacity number for planning.
5. **Soak** last. It is the most expensive in time, so run it on a build that already passed the others.

## When each one runs in a delivery pipeline

| Test | When | Why then |
|---|---|---|
| Smoke | every commit or pull request | fast, catches broken scripts and broken builds |
| Load | every night, or before a release | long enough to be meaningful, short enough to run daily |
| Stress, spike | before a release, before a known event (a sale, a launch) | answers a question about a specific risk |
| Breakpoint | after an architecture or infrastructure change | the limit only moves when something big changes |
| Soak | weekly, or before a major release | leaks need hours to show |

## What each test can and cannot tell you

| Test | It can tell you | It cannot tell you |
|---|---|---|
| Smoke | the script and system work | anything about performance |
| Load | targets are met at expected load | what happens above that load |
| Stress | how the system degrades and recovers | the exact limit (steps are coarse) |
| Spike | whether a sudden jump is survived | behaviour under long sustained load |
| Breakpoint | the rate where targets are missed | whether that rate can be held for hours |
| Soak | stability over time | the capacity limit |

## Common mistakes

- Running only a load test and calling the system "performance tested".
- Using a different script for each test type. Keep one journey and change only the shape; then results can be
  compared. The profiles lesson does this with one script and one JSON file.
- Choosing the user count by feel. It comes from the workload model (the next section).
- Running a breakpoint or stress test against a shared environment without telling anybody.
- Treating a red stress or breakpoint test as a failed test. Finding the limit is the purpose.

## Numbers from this section's runs

See `../RUNLOG.md` for the real output of each script against the one-CPU QuickPizza.
