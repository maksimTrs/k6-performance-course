#!/usr/bin/env bash
# Scaling out: does double the instances give double the throughput
# Run:  bash 03_scale_out.sh          (about 6 minutes; needs the capacity lab from the breakpoint lesson)
# Same staircase test twice: against ONE instance (port 18091) and against TWO
# instances behind the same load balancer (port 18092). Each instance has 1 CPU.

# --- keep
# Setup that is not typed on camera.
set -uo pipefail
cd "$(dirname "$0")"
mkdir -p ../results
ulimit -n 65535 2>/dev/null || true
# The staircase: 500, 1000, ... 8000 requests/second, 10 s per step.
export START=500 STEP=500 STEPS=16 HOLD=10

# ---
# One function runs the staircase against a port and saves the summary as
# JSON. The exit code is ignored on purpose: the last steps are SUPPOSED to
# fail, that is how we find the limit.
run() {
  k6 run --quiet -e BASE_URL="http://localhost:$1" --summary-export "../results/scale_$2.json" \
    01_breakpoint_to_capacity.js > "../results/scale_$2.log" 2>&1 || true
}

# ---
# Run both. Between the runs nothing changes except the port, so the only
# difference is the number of instances. While the second one runs, take
# one CPU reading of every container: we will need it to explain the result.
echo "one instance ..."
run 18091 one
echo "two instances ..."
( sleep 120; docker stats --no-stream --format '{{.Name}} cpu={{.CPUPerc}}' | grep capacity > ../results/scale_two.cpu ) &
run 18092 two
wait

# ---
# The capacity number of a run is the highest step where p95 AND the error
# rate AND the dropped iterations all passed. The helper reads it from the
# summary JSON, so nobody picks the number by eye.
ONE=$(python3 ../capacity_from_summary.py ../results/scale_one.json)
TWO=$(python3 ../capacity_from_summary.py ../results/scale_two.json)
echo "capacity with one instance : $ONE requests/second"
echo "capacity with two instances: $TWO requests/second"
# If the TOP step still passed, the real capacity is higher than the staircase went.
[ "$TWO" -ge $((START + (STEPS - 1) * STEP)) ] && echo "WARNING: two instances never failed a step; raise STEPS, the factor below is only a lower bound"

# ---
# The result is a ratio. 2.0 is perfect scaling. Less than 2 means the two
# instances share something: the database, a lock, the load balancer, or
# the CPU of this machine. The ratio goes into the capacity plan (the headroom lesson).
python3 -c "
one, two = $ONE, $TWO
print(f'scaling factor: {two / one:.2f}  (efficiency {two / one / 2:.0%})' if one else 'the one-instance run never passed a step')"

# ---
# Then look for WHAT is shared. The CPU reading from the middle of the
# two-instance run shows who was busy: if the database is near its limit,
# a third shop instance would add almost nothing.
echo "CPU during the two-instance run:"
cat ../results/scale_two.cpu
