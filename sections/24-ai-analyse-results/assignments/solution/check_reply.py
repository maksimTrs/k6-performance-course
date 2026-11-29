#!/usr/bin/env python3
# Assignment helper: check a hand-written (or model-written) comparison reply against a run's comparison.json.
#   python3 check_reply.py <candidate-run-dir> <reply.json>
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "ai" / "analysis"))
import packlib  # noqa: E402

run_dir, reply_file = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
pack = packlib.load(run_dir / "comparison.json")
data = json.loads(reply_file.read_text())
reply = data.get("reply", data)
accepted, rejected, problems = packlib.validate_findings(pack, reply)
print(f"accepted {len(accepted)}, rejected {len(rejected)}, verdict problems {len(problems)}")
for f in accepted:
    print(f"  ok        {f['title']}")
for item in rejected:
    print(f"  REJECTED  {item['finding']['title']}: {'; '.join(item['reasons'])}")
for p in problems:
    print(f"  VERDICT   {p}")
sys.exit(1 if rejected or problems else 0)
