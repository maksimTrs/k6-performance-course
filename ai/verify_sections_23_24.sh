#!/usr/bin/env bash
# Runs every runnable file of Sections 23 and 24 and prints one line per file: expected exit code, real exit code.
# Needs: k6 v2.4, QuickPizza on 3333, SlowShop on 8081, the observability stack (Grafana 3000), Chrome,
# and mcp-grafana (MCP_GRAFANA_BIN). About 6 minutes.
#   bash ai/verify_sections_23_24.sh
cd "$(dirname "$0")/.." || exit 1
S23=sections/23-ai-write-tests; S24=sections/24-ai-analyse-results; M=$S23/final/10_mistakes
export AI_PROVIDER=fake K6_BROWSER_HEADLESS=true
fails=0
t() { # t <expected-exit> <label> <command...>
  want=$1; label=$2; shift 2
  "$@" > /tmp/verify_23_24.out 2>&1; got=$?
  if [ "$got" = "$want" ]; then mark=ok; else mark=MISMATCH; fails=$((fails + 1)); fi
  printf '%-9s want=%-3s got=%-3s %s\n' "$mark" "$want" "$got" "$label"
}
RID=$(date +%s)
t 0  "23.3 mcp tools tour"            python3 $S23/final/03_mcp_tools_tour.py
t 0  "23.4 prompt to script"          k6 run -q $S23/final/04_prompt_to_script.js
t 0  "23.5 openapi suite"             k6 run -q $S23/final/05_openapi_suite.js
t 0  "23.5 openapi suite (slowshop)"  k6 run -q ai/golden/05_openapi_suite_slowshop.js
t 0  "23.5 generated client demo"     k6 run -q ai/golden/05_generated_client_demo.ts
t 0  "23.6 har to k6"                 k6 run -q $S23/final/06_har_to_k6.js
t 0  "23.6 postman to k6"             k6 run -q $S23/final/06_postman_to_k6.js
t 0  "23.7 playwright to k6 browser"  k6 run -q $S23/final/07_playwright_to_k6_browser.js
t 0  "m1 flawed (rate not held)"      k6 run -q $M/m1_wrong_executor_flawed.js
t 0  "m1 fixed"                       k6 run -q $M/m1_wrong_executor_fixed.js
t 0  "m2 flawed (no think time)"      k6 run -q $M/m2_no_think_time_flawed.js
t 0  "m2 fixed"                       k6 run -q $M/m2_no_think_time_fixed.js
t 99 "m3 flawed (7 of 8 rejected)"    k6 run -q -e RUN_ID=f$RID $M/m3_shared_data_flawed.js
t 0  "m3 fixed"                       k6 run -q -e RUN_ID=x$RID $M/m3_shared_data_fixed.js
t 0  "m4 flawed (secret in log)"      k6 run -q $M/m4_hardcoded_secrets_flawed.js
t 0  "m4 fixed"                       k6 run -q --secret-source=mock=qp_password=12345678 $M/m4_hardcoded_secrets_fixed.js
t 99 "m4 fixed, no secret source"     k6 run -q $M/m4_hardcoded_secrets_fixed.js
t 99 "m5 flawed (401 and 404)"        k6 run -q $M/m5_no_correlation_flawed.js
t 0  "m5 fixed"                       k6 run -q $M/m5_no_correlation_fixed.js
t 0  "m6 flawed (all checks fail)"    k6 run -q $M/m6_cannot_fail_flawed.js
t 99 "m6 fixed, no token"             k6 run -q $M/m6_cannot_fail_fixed.js
t 0  "m6 fixed, with token"           k6 run -q -e TOKEN=abcdef0123456789 $M/m6_cannot_fail_fixed.js
t 0  "m7 flawed (TypeError, exit 0)"  k6 run -q $M/m7_invented_api_flawed.js
t 0  "m7 fixed"                       k6 run -q $M/m7_invented_api_fixed.js
t 0  "m8 flawed (22 metric names)"    k6 run -q $M/m8_url_cardinality_flawed.js
t 0  "m8 fixed"                       k6 run -q $M/m8_url_cardinality_fixed.js
t 0  "23 assignment input"            k6 run -q $S23/assignments/ai_generated_ratings_test.js
t 0  "23 assignment solution"         k6 run -q --secret-source=mock=qp_new_user_password=assignment-pass-1 $S23/assignments/solution/fixed.js
t 0  "24.1 evidence validator"        python3 $S24/final/01_evidence_validator.py
t 0  "24.2 pack (baseline)"           python3 $S24/final/02_build_results_pack.py ai/analysis/runs/baseline
t 0  "24.2 pack (candidate)"          python3 $S24/final/02_build_results_pack.py ai/analysis/runs/candidate
t 0  "24.3 analyse (fake)"            python3 $S24/final/03_analyse_run.py ai/analysis/runs/candidate
t 1  "24.4 compare (regression=1)"    python3 $S24/final/04_compare_runs.py ai/analysis/runs/baseline ai/analysis/runs/candidate
t 0  "24.5 grafana mcp queries"       python3 $S24/final/05_grafana_mcp_queries.py ai/analysis/runs/candidate
t 0  "24.6 root cause replay"         python3 $S24/final/06_root_cause_replay.py ai/analysis/runs/candidate
t 0  "24.8 pr comment (dry run)"      python3 $S24/final/08_post_pr_comment.py ai/analysis/runs/candidate --dry-run
t 0  "24.9 stakeholder report"        python3 $S24/final/09_draft_report.py ai/analysis/runs/candidate
t 0  "24.10 redact and estimate"      python3 $S24/final/10_redact_and_estimate.py ai/samples/quickpizza-session.har
t 0  "24 assignment checker"          python3 $S24/assignments/solution/check_reply.py ai/analysis/runs/candidate ai/analysis/recorded/compare_baseline_candidate.json
rm -f /tmp/verify_23_24.out ai/samples/quickpizza-session.redacted.har
echo "mismatches: $fails"
exit "$fails"
