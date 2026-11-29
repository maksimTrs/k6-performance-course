# Golden answer: a test written to the framework's rules (lesson 23.9)

`framework/` belongs to Section 10. These two files are what the AI should produce for
`ai/prompts/09_framework_test.md` when `CLAUDE.md` and the `course-k6-framework` skill are installed.
They are kept here, outside `framework/`, so the framework stays exactly as Section 10 left it.

```bash
cp ai/golden/framework/flows/repeat-customer.flow.ts framework/flows/
cp ai/golden/framework/tests/repeat-customer.test.ts framework/tests/
cd framework && make run TEST=tests/repeat-customer.test.ts PROFILE=smoke
```

Review points: no URL, no `k6/http` import, no `sleep`, no VUs or duration in the test, ids taken from responses,
`expectOk` on every call, an early return when a step fails.
