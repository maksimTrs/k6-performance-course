# The command typed on camera (lesson "Grafana MCP"): registers the Grafana MCP server with Claude Code.
# Default scope is "local": Claude Code stores it in ~/.claude.json under this project (not in the repo).
# The same server as a project file is in 25.5_mcp_grafana.json (save it as .mcp.json in the project root).
claude mcp add --env GRAFANA_URL=http://localhost:3000 --transport stdio grafana -- ~/bin/mcp-grafana --disable-write
