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
nofile=$(ulimit -n)
if [ "$nofile" = "unlimited" ] || [ "$nofile" -ge 65535 ]; then
  pass "open files (ulimit -n)" "$nofile"
else
  bad "open files (ulimit -n)" "$nofile" "ulimit -n 250000   (this shell only; hard limit is $(ulimit -Hn))"
fi

# ---
# Check 2: local ports. Each outgoing connection to the SAME target ip:port
# needs its own local port. The range below is how many you can have at once.
# The default 32768-60999 gives about 28000. Widen it for big tests.
read -r lo hi < /proc/sys/net/ipv4/ip_local_port_range
ports=$((hi - lo + 1))
if [ "$ports" -ge 60000 ]; then
  pass "local port range" "$lo-$hi ($ports ports)"
else
  bad "local port range" "$lo-$hi ($ports ports)" "sudo sysctl -w net.ipv4.ip_local_port_range='1024 65535'"
fi

# ---
# Check 3: reuse of ports in TIME_WAIT. A closed connection keeps its port
# busy for about 60 seconds. With tcp_tw_reuse on (1 or 2) the kernel may
# reuse it for a new outgoing connection. The common mistake is to turn off
# keep-alive in the script: then every request burns a port.
tw=$(cat /proc/sys/net/ipv4/tcp_tw_reuse)
if [ "$tw" -ge 1 ]; then
  pass "tcp_tw_reuse" "$tw"
else
  bad "tcp_tw_reuse" "$tw" "sudo sysctl -w net.ipv4.tcp_tw_reuse=1"
fi

# ---
# Check 4: the connection tracking table. Docker and Kubernetes hosts track
# every connection in the kernel (conntrack). When the table is full the kernel
# drops packets and k6 reports timeouts that the app never saw.
if [ -r /proc/sys/net/netfilter/nf_conntrack_max ]; then
  ct_max=$(cat /proc/sys/net/netfilter/nf_conntrack_max)
  ct_now=$(cat /proc/sys/net/netfilter/nf_conntrack_count)
  if [ "$ct_max" -ge 262144 ]; then
    pass "conntrack table" "$ct_now used of $ct_max"
  else
    bad "conntrack table" "$ct_now used of $ct_max" "sudo sysctl -w net.netfilter.nf_conntrack_max=1048576"
  fi
else
  pass "conntrack table" "not loaded (no NAT on this host)"
fi

# ---
# Check 5: is the plan realistic for this machine? Two rough rules:
#   CPU:   one core drives very roughly 1000-2000 simple HTTP requests per second
#          (your script decides: checks, JSON parsing and TLS all cost CPU).
#   ports: without keep-alive you need rate x 60 s of ports. With keep-alive
#          you need about one port per VU.
# These are starting points to MEASURE against, not promises.
cores=$(nproc)
mem_gb=$(awk '/MemTotal/ {printf "%d", $2/1024/1024}' /proc/meminfo)
need_ports=$((TARGET_RPS * 60))
echo "----"
echo "machine: $cores cores, $mem_gb GB RAM, target: $TARGET_RPS requests/second"
echo "CPU rule of thumb: $((cores * 1000))-$((cores * 2000)) simple requests/second from this box"
if [ "$need_ports" -gt "$ports" ]; then
  echo "ports: without keep-alive you would need $need_ports ports, you have $ports -> keep connections open"
else
  echo "ports: $ports is enough even without keep-alive ($need_ports needed)"
fi

# ---
# The last rule is the one people skip: watch the load generator DURING the run.
# If k6 uses more than about 80 percent of the CPU, the numbers measure k6,
# not your application. Then you need a second machine (the rest of this section).
echo "during the run:  top -b -n1 -p \$(pgrep -d, k6) | tail -3    # keep k6 under ~80% of all cores"
echo "warnings: $warn"
exit $([ "$warn" -eq 0 ] && echo 0 || echo 1)
