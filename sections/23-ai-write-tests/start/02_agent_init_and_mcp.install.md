# 23.2 `k6 x agent init` and the k6 MCP server

Verified on the build box with k6 v2.4.0 (mcp-k6 v0.7.0, xk6-subcommand-agent v0.2.1). Raw output: `ai/reference/`.

## intro
k6 now ships its own AI tooling behind `k6 x`. One command writes the files Claude Code needs; a second one is a
small server that lets the assistant validate and run scripts and read the k6 docs for your exact version.
Nothing here needs a Grafana account or an API key. The assistant itself (Claude Code) needs its own login.

## cmd: k6 version
Check the version first. The `k6 x` commands in this lesson need k6 v2; ours prints v2.4.0.

## cmd: k6 x
`k6 x` is the home of extension subcommands. Today it lists five: agent, docs, explore, mcp and openapi.

## cmd: k6 x explore --type subcommand
`explore` reads the official extension registry. These five rows are the Go modules behind the five subcommands, with their versions.

## cmd: k6 x mcp --help
The first run of any `k6 x` subcommand downloads a custom k6 binary that contains it. You see two log lines, "Downloading custom k6 binary" and "Custom k6 binary ready", and the cache lands in `~/.cache/k6/builds`. It needs internet once; after that it is instant.

## cmd: mkdir -p ~/k6-ai-demo && cd ~/k6-ai-demo && git init -q .
An empty project, so we can see exactly what the next command writes.

## cmd: k6 x agent list
Six assistants are supported: Claude Code, Cline, Codex CLI, Cursor, OpenCode and VS Code Copilot. Below them are the eleven skills that ship inside the binary.

## cmd: k6 x agent status
Before we start, every assistant shows a minus sign, and the last line confirms that k6 with MCP support was found.

## cmd: k6 x agent init claude-code --dry-run
A dry run prints the plan and writes nothing: skill files to create under `.claude/skills`, and two small JSON files to merge.

## cmd: k6 x agent init claude-code
Now for real. It reports 45 files created.

## cmd: cat .mcp.json
This is the important file. It tells Claude Code to start a server named `k6` by running `k6 x mcp` and to talk to it over standard input and output.

## cmd: cat .claude/settings.local.json
This one pre-approves that server for this project, so Claude Code does not ask on every start. It is a local file; do not commit it for your team without agreeing on it.

## cmd: ls .claude/skills
Eleven skills. A skill is a folder with a SKILL.md that the assistant reads when a request matches its description. Four of them are about Grafana Cloud k6 and need a cloud login to do anything.

## cmd: k6 x agent status
Claude Code now has a plus sign. Running init a second time is safe: it updates the two JSON files and leaves the skills alone unless you add `--force`.

## cmd: claude mcp list
Inside the project, Claude Code now lists the k6 server. Start `claude`, type `/mcp`, and you see six tools and two prompts. (This step needs a logged-in Claude Code; it was not run on the build box.)

## outro
That is the whole setup: one command, 45 files, no account. In the next lesson we call each tool by hand, with a
thirty-line Python client, so you know what the assistant can and cannot see before you trust it.
