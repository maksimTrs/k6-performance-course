# Project rules for AI assistants: k6 performance course repo

You are working in a k6 (v2.4) performance-testing repository. These rules are short on purpose. Follow all of them.

## Hard rules
1. **Targets are local only.** QuickPizza `http://localhost:3333`, SlowShop `http://localhost:8081`. Never write
   or run a test against any other host. If I name another host, stop and ask.
2. **No secrets in files.** No passwords, tokens or keys in scripts, prompts or logs. Use `k6/secrets` with
   `--secret-source`, or `__ENV` for values that are not secret. The seeded demo passwords are the only exception.
3. **Do not invent APIs.** Before using a k6 function or option you have not used in this session, look it up:
   `k6 x docs <topic>` in the shell, or the `list_sections` and `get_documentation` tools. Never use
   `k6/experimental/browser`, `options.ext.loadimpact`, `k6 login`, `--out influxdb`, or the FID web vital.
4. **Do not invent endpoints.** Read `apps/quickpizza/quickpizza-openapi.yaml` or `apps/slowshop/openapi.yaml`.
5. **Small runs unless told otherwise.** At most 20 VUs and 30 seconds. `run_script` and `validate_script`
   send real requests.

## Where code goes
New tests live in `framework/` and follow its layers. Use the `course-k6-framework` skill for the details.
One-off scripts for a lesson live in `sections/NN-*/final/`.

## Proof before "done"
1. `cd framework && make check` (types, lint, format).
2. A smoke run: `make run TEST=tests/<your>.test.ts PROFILE=smoke`.
3. Show me the THRESHOLDS block, the exit code, and any `level=error` line from stderr.
   `validate_script` answers `"valid": true` when the script throws at run time; the error is only in `stderr`.
   A run with 0 requests or 0 checks is a failure, even if every threshold is green.

## When you report results
Every number you state must come from a command output you show. If you did not measure it, say so.
