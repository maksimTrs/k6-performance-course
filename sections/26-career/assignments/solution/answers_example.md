# Example format for Part 1 (the content must be yours)

The numbers below are placeholders. The format is what matters: question, evidence, two notes.

## Q10 (group B): check versus threshold

- Evidence used: `framework/tests/slowshop.test.ts`, run of `<date>`; the run where the check
  "order created" failed `<N>` times and the build still passed until I added `checks: ['rate>0.99']`.
- Cut next time: the definition of a check took 30 seconds; one sentence is enough.
- Missing: I did not say the exit code is 99.

## Q15 (group C): preAllocatedVUs, maxVUs, dropped iterations

- Evidence used: Section 6 arrival-rate script at `<N>` iterations/s; `dropped_iterations` was
  `<N>` with `preAllocatedVUs: <N>` and 0 after raising it to `<N>`.
- Cut next time: reading the option names out one by one.
- Missing: how I sized the pool (rate x iteration duration).

## Q20 (group D), Q27 (group E), Q39 (group I)

Same three lines for each.

## Part 2 self-check, the `-e TOKEN=` question

`-e TOKEN=` sets an empty string, but the script uses `__ENV.TOKEN || 'abcdef...'`, and an empty
string is falsy, so the default token is used and the run still passes. To really send no token,
change `||` to `??`: QuickPizza then answers 401, the check `code 200` fails, the `checks`
threshold fails and k6 exits with code 99. This is the `||` versus `??` difference from
`03_js_for_k6/10_optional_chaining.js`.
