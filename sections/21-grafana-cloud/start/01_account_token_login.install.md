# Free account, stack, token, `k6 cloud login`

needs-owner-account: the commands marked (account) need a Grafana Cloud account and were not run on the build box. Every command's `--help` was checked on k6 v2.4.0.

VERIFY: the macOS config path in the `cat` step, the exact prompts of interactive login, and where the token page sits in the Grafana Cloud UI.

## intro
Grafana Cloud k6 stores and graphs your test runs, and can also generate the load for you. You need three things: a free Grafana Cloud account, the stack that account gives you, and an API token. The old commands `k6 login cloud` and `k6 cloud script.js` are gone in k6 v2. Everything now lives under `k6 cloud`.

## cmd: k6 version
The cloud commands in this section need k6 v2; this course uses 2.4.0.

## cmd: k6 cloud --help
All cloud features are subcommands of `k6 cloud`: login, run, upload, and the list commands for projects, tests and load zones.

## cmd: k6 cloud login --help
Login takes a token and a stack; `-s` shows what is stored and `-r` removes it.

## cmd: k6 cloud login -s
Before logging in, the stored token, stack and default project are all shown as not set.

## cmd: k6 cloud login
(account) Interactive login: k6 asks for the API token and then for the stack, which you can give as the full URL or just the slug, the first part of your-name.grafana.net.

## cmd: k6 cloud login --token "$K6_CLOUD_TOKEN" --stack my-stack-slug
(account) The same without questions, for a setup script; the token comes from an environment variable so it does not end up in your shell history.

## cmd: k6 cloud login -s
(account) Now the token, the stack id, the stack URL and the default project id are filled in; this is the first thing to check when a cloud command says it is not authenticated.

## cmd: cat ~/.config/k6/config.json
(account) Login is nothing more than this file; on macOS it is under ~/Library/Application Support/k6. Anyone who can read the file can use your token, which is why CI uses environment variables instead.

## cmd: K6_CLOUD_TOKEN=$K6_CLOUD_TOKEN K6_CLOUD_STACK_ID=123456 k6 cloud project list
(account) The two environment variables do the same as a login, for one command, and leave nothing on disk; this is the form for pipelines.

## cmd: k6 cloud login -r
(account) Reset removes the stored token and stack from this machine; do this on any machine that is not yours.

## outro
You have an account, a stack and a token, and k6 knows all three. Two kinds of token exist: a personal token tied to you, and a stack token for machines such as a CI server. In the next lesson we use the login for the first real cloud run.
