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


# ---
# Run both. Between the runs nothing changes except the port, so the only
# difference is the number of instances. While the second one runs, take
# one CPU reading of every container: we will need it to explain the result.


# ---
# The capacity number of a run is the highest step where p95 AND the error
# rate AND the dropped iterations all passed. The helper reads it from the
# summary JSON, so nobody picks the number by eye.


# ---
# The result is a ratio. 2.0 is perfect scaling. Less than 2 means the two
# instances share something: the database, a lock, the load balancer, or
# the CPU of this machine. The ratio goes into the capacity plan (the headroom lesson).


# ---
# Then look for WHAT is shared. The CPU reading from the middle of the
# two-instance run shows who was busy: if the database is near its limit,
# a third shop instance would add almost nothing.
