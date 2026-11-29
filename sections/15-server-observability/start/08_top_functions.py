#!/usr/bin/env python3
# Read a flame graph as a table: which functions cost the most
# Run:  python3 08_top_functions.py slowshop 3m                       CPU, last 3 minutes
#       python3 08_top_functions.py slowshop 3m lock                  time spent waiting for locks
#       python3 08_top_functions.py slowshop 3m cpu 'span_name="POST /api/orders"'
# A flame graph is a picture of a tree. This prints the same data as a
# list, which is easier to paste into a report and to compare between runs.

# --- keep
# Setup that is not typed on camera.
import json
import sys
import time
import urllib.request

PYROSCOPE = "http://localhost:4040"
TYPES = {
    "cpu": "process_cpu:cpu:nanoseconds:cpu:nanoseconds",
    "alloc": "memory:alloc_in_new_tlab_bytes:bytes:space:bytes",
    "lock": "mutex:delay:nanoseconds:mutex:count",
}
service = sys.argv[1] if len(sys.argv) > 1 else "slowshop"
window = sys.argv[2] if len(sys.argv) > 2 else "3m"
kind = sys.argv[3] if len(sys.argv) > 3 else "cpu"
extra = sys.argv[4] if len(sys.argv) > 4 else ""
seconds = int(window[:-1]) * {"s": 1, "m": 60, "h": 3600}[window[-1]]

# ---
# Ask Pyroscope for ONE merged flame graph of everything that matches:
# a profile type, a label selector (like Prometheus), a time range.
# Every 15 seconds the app uploaded a small profile; the server adds
# them up. That merge is why a longer test gives a sharper picture.


# ---
# The answer is the flame graph itself: "names" is the list of function
# names, "levels" is one list per depth of the stack. In each level the
# numbers come in groups of four: offset, total, self, index into names.
#   total = time in this function AND everything it called (the bar's width)
#   self  = time in this function's own code (the part with nothing above it)


# ---
# Two rankings answer two different questions.
# By SELF: where is the CPU actually burning? Often library code
# (hashing, JSON, the database driver).
# By TOTAL, our own packages only: which of OUR methods is responsible
# for calling all that? That is the line you can change.
