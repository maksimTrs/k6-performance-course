#!/usr/bin/env bash
# How much one machine can do; tuning the OS
# Run:  bash 01_os_tuning_check.sh            (check only, changes nothing)
#       TARGET_RPS=20000 bash 01_os_tuning_check.sh
# A load generator is a normal Linux process. Before you blame k6 or the app,
# check that the operating system lets one process open enough sockets.

# --- keep
# Small helpers: one line per check, PASS or WARN, and a counter for the exit code.
set -u
TARGET_RPS="${TARGET_RPS:-5000}"
warn=0
pass() { printf 'PASS  %-34s %s\n' "$1" "$2"; }
bad()  { printf 'WARN  %-34s %s\n' "$1" "$2"; printf '      fix: %s\n' "$3"; warn=$((warn + 1)); }

# ---
# Check 1: open files. Every TCP connection is a file descriptor.
# The default soft limit on most Linux boxes is 1024, so a test with
# 2000 VUs fails with "too many open files" long before the app is stressed.
# We want at least 65535 for the shell that starts k6.


# ---
# Check 2: local ports. Each outgoing connection to the SAME target ip:port
# needs its own local port. The range below is how many you can have at once.
# The default 32768-60999 gives about 28000. Widen it for big tests.


# ---
# Check 3: reuse of ports in TIME_WAIT. A closed connection keeps its port
# busy for about 60 seconds. With tcp_tw_reuse on (1 or 2) the kernel may
# reuse it for a new outgoing connection. The common mistake is to turn off
# keep-alive in the script: then every request burns a port.


# ---
# Check 4: the connection tracking table. Docker and Kubernetes hosts track
# every connection in the kernel (conntrack). When the table is full the kernel
# drops packets and k6 reports timeouts that the app never saw.


# ---
# Check 5: is the plan realistic for this machine? Two rough rules:
#   CPU:   one core drives very roughly 1000-2000 simple HTTP requests per second
#          (your script decides: checks, JSON parsing and TLS all cost CPU).
#   ports: without keep-alive you need rate x 60 s of ports. With keep-alive
#          you need about one port per VU.
# These are starting points to MEASURE against, not promises.


# ---
# The last rule is the one people skip: watch the load generator DURING the run.
# If k6 uses more than about 80 percent of the CPU, the numbers measure k6,
# not your application. Then you need a second machine (the rest of this section).
