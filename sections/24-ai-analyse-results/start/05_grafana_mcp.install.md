# Installing the Grafana MCP server (mcp-grafana)

Verified on the build box: mcp-grafana v2.3.0 (released 2026-11-10), against the course Grafana on port 3000
with anonymous admin access. Tool list saved in `ai/reference/grafana-mcp-tool-names.json` (80 tools).

## intro
The k6 MCP server lets an assistant write and run tests. It cannot see your servers. The Grafana MCP server
gives the assistant read access to the same Prometheus, Loki, Tempo and Pyroscope data you look at in Grafana.
It is one binary from Grafana Labs, and it talks to Grafana's HTTP API, so it sees exactly what your Grafana
login may see.

## cmd: curl -sLO https://github.com/grafana/mcp-grafana/releases/download/v2.3.0/mcp-grafana_Linux_x86_64.tar.gz
Download the release for your system from the project's GitHub releases page; there are builds for macOS, Windows and Linux.

## cmd: curl -sLO https://github.com/grafana/mcp-grafana/releases/download/v2.3.0/mcp-grafana_2.3.0_checksums.txt && sha256sum -c --ignore-missing mcp-grafana_2.3.0_checksums.txt
Check the download against the published checksum. This tool will hold a Grafana token, so we verify what we install.

## cmd: tar xzf mcp-grafana_Linux_x86_64.tar.gz && mkdir -p ~/bin && mv mcp-grafana ~/bin/ && ~/bin/mcp-grafana --version
Unpack it, put the binary somewhere on your path, and ask for the version. Ours prints 2.3.0.

## cmd: export GRAFANA_URL=http://localhost:3000
The server needs to know where Grafana is. Our course Grafana allows anonymous admin, so that is all. A real Grafana needs a service account token in GRAFANA_SERVICE_ACCOUNT_TOKEN: give that account the Viewer role, and never put the token in a file you commit.

## cmd: MCP_GRAFANA_BIN=~/bin/mcp-grafana python3 ai/mcp/mcp_client.py --server grafana list
Before any AI is involved, list what the server offers with our own client: 80 tools. Many of them can change things, such as update_dashboard and alerting_rules_write.

## cmd: MCP_GRAFANA_BIN=~/bin/mcp-grafana python3 ai/mcp/mcp_client.py --server grafana call list_datasources
One real call. It returns the four datasources and their UIDs: prometheus, loki, tempo and pyroscope. Every query tool asks for one of these UIDs.

## cmd: claude mcp add --env GRAFANA_URL=http://localhost:3000 --transport stdio grafana -- ~/bin/mcp-grafana --disable-write
This registers the server with Claude Code for the current project. The `--disable-write` flag removes the tools that change Grafana: for analysis the assistant should only read. We checked the flag with our own client: 80 tools without it, 63 with it. (The `claude mcp add` command itself needs a logged-in Claude Code and was not run on the build box.)

## cmd: python3 sections/24-ai-analyse-results/final/05_grafana_mcp_queries.py ai/analysis/runs/candidate
The lesson script makes the four calls an assistant makes during an investigation, against a real run: the load test's p95 from Prometheus, the app's outbound calls, warning lines from Loki and slow traces from Tempo.

## outro
The assistant can now look, not only write. Looking is not understanding: in the next lesson we give it a
method, hypothesis then query then confirm or reject, and we check each step.
