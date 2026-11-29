#!/usr/bin/env python3
"""Build the comment-only start copy of a KEY=VALUE file (make_starter copies .env files unchanged).
   env_starter.py <final.env> <start.env>    -- code under '# ---' blocks removed, '# --- keep' blocks kept."""
import sys

out, skip = [], False
for line in open(sys.argv[1]).read().split("\n"):
    s = line.strip()
    if s.startswith("# ---"):
        skip = s == "# ---"
        out.append(line)
        continue
    if skip and s and not s.startswith("#"):
        continue
    out.append(line)
open(sys.argv[2], "w").write("\n".join(out))
