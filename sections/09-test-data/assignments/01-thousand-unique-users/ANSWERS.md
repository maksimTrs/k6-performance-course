# Assignment 9.1: answers to "Check yourself"

**Run it a second time without regenerating the file.**
Every registration answers `400 username already taken`, `users_registered` stays at 0, all three
thresholds fail and k6 exits with code 99. The logins still succeed, because the users exist.
This data is *consumed* by the test: one file is good for one run. Either regenerate it before
each run (new run id) or delete the users afterwards. Recorded in `../../RUNLOG.md`.

**`per-vu-iterations`, 20 VUs x 50 iterations.**
`exec.scenario.iterationInTest` still works: it is unique across the whole scenario with every
executor. The explicit alternative gives each VU its own slice of the file:
`(exec.vu.idInTest - 1) * 50 + exec.vu.iterationInScenario`.

**`users[exec.vu.idInTest % users.length]`.**
Each VU would use one single row for all of its iterations, so only 20 rows are ever used.
The first registration per VU succeeds, the other 980 fail with 400.
