# Prompt: a new test inside the course framework

Run Claude Code in the repo root with `CLAUDE.md` and the `course-k6-framework` skill installed
(`sections/23-ai-write-tests/final/09_install_rules.sh`). The point of the lesson: the prompt is short because
the rules live in the project.

```text
Add a test for the "repeat customer" journey on QuickPizza: sign up, log in, order three pizzas one after the
other, rate each one with a random 1 to 5 stars, then read the list of ratings and check ours are in it.
```

Expected, without being told: a new flow in `framework/flows/`, a new test in `framework/tests/`, no URL, no
sleep(), no http import, thresholds from `buildOptions`, `make check` and a smoke run shown as proof.
Golden answer: `ai/golden/framework/`.
