# Capstone brief: the requirements and the SLOs

This lesson has no script. On screen: `capstone/BRIEF.md`, `capstone/slos.json`, `capstone/CHECKLIST.md`.

## What to read out and point at

1. **The question** (BRIEF section "is SlowShop ready for the sale?"): a performance test answers a
   business question. If you cannot say the question in one sentence, do not start scripting.
2. **The traffic table** (BRIEF section 1): sessions per hour, not requests per second. The business
   never gives you requests per second. Turning one into the other is the workload-model lesson.
3. **The SLOs** (BRIEF section 2): six lines, each with a number and a place where it is measured.
   S5 is about the TEST, not the system: a test with dropped iterations proves nothing.
4. **`slos.json`**: the same numbers for the machine. The thresholds in the gate lesson are generated from
   this file, so the document and the gate cannot drift apart.
5. **The deliverables and the checklist**: seven deliverables, 22 boxes. The other capstone lessons build one
   deliverable each.

## Commands shown

```bash
cat capstone/BRIEF.md
python3 -m json.tool capstone/slos.json
bash capstone/plant_release.sh          # deploy the release under test (do not open the file yet)
curl -s http://localhost:8081/health
```

## The common mistake

Starting with a script. The script is deliverable 2 of 7. The first deliverable is arithmetic.
