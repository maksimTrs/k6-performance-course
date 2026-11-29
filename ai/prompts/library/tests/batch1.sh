#!/usr/bin/env bash
cd ~/k6c/s28lab
r() { bash tests/run_prompt_test.sh "$@" >> results/batch1.log 2>&1; }
r T06_p3.6_littles_law Read
r T07_p4.8_modernise mcp__k6 Read
r T08_p4.6_locust_mapping Read
r T09_p5.1_eight_mistakes Read
r T10_p5.2_can_it_fail Read
r T11_p6.1_run_summary Read
r T12_p6.3_comparable Read
r T13_p7.1_promql mcp__grafana Read
r T14_p7.6_traceql mcp__grafana Read
r T15_p8.1_p8.2_hypotheses mcp__grafana Read
r T16_p8.7_report Read
r T17_p9.3_wrapper Write Read "Bash(k6:*)" "Bash(sh:*)" "Bash(bash:*)" "Bash(chmod:*)" "Bash(mkdir:*)" "Bash(cat:*)" "Bash(./ci/run_k6.sh:*)" "Bash(ci/run_k6.sh:*)"
r T18_p9.8_safe_comment Read
echo BATCH DONE >> results/batch1.log
