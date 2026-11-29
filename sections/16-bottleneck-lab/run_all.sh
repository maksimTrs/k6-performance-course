#!/usr/bin/env bash
# Every lab round in order (about 17 minutes; lesson 5 is a 3 minute soak, run twice).
#   bash run_all.sh            all nine
#   bash run_all.sh 2 7        only lessons 2 and 7
# Then: python3 final/10_before_after.py --all --write
cd "$(dirname "$0")" || exit 1
ROUNDS="1:01_n_plus_one.js:n_plus_one 2:02_missing_index.js:missing_index 3:03_pool_exhaustion.js:small_pool 4:04_thread_pool_saturation.js:thread_starve 5:05_memory_leak_soak.js:memory_leak 6:06_slow_downstream.js:slow_supplier 7:07_cache_stampede.js:cache_stampede 8:08_lock_contention.js:lock_contention 9:09_rate_limiting.js:rate_limit"
WANT=" ${*:-1 2 3 4 5 6 7 8 9} "
for R in $ROUNDS; do
  N="${R%%:*}"
  REST="${R#*:}"
  case "$WANT" in *" $N "*) ;; *) continue ;; esac
  echo
  echo "################ lesson 16.$N  ${REST##*:}"
  if [ "$N" = 5 ]; then
    EVIDENCE_AT=160 bash run_lab.sh "${REST%%:*}" "${REST##*:}"
  else
    bash run_lab.sh "${REST%%:*}" "${REST##*:}"
  fi
done
python3 final/10_before_after.py --all --write > /dev/null
echo
echo "LAB_DONE  (write-up: results/WRITEUP.md)"
