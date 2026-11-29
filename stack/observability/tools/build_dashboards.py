#!/usr/bin/env python3
"""Builds the six provisioned Grafana dashboards as plain JSON.

    python3 tools/build_dashboards.py        (run from stack/observability)

Why a generator: six dashboards share the same panel shapes. Writing them
by hand means the same 60 lines of JSON per panel and one typo per page.
The JSON files in grafana/dashboards/ are what Grafana loads; this script
only exists so they stay consistent. Edit here, run, commit both.

Every query here was run against the stack on the build box.
"""
import json
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "grafana", "dashboards")
PROM = {"type": "prometheus", "uid": "prometheus"}
LOKI = {"type": "loki", "uid": "loki"}

# Selectors reused in the k6 dashboard.
K6 = 'testid=~"$testid"'
K6S = 'testid=~"$testid", scenario=~"$scenario"'
K6N = 'testid=~"$testid", scenario=~"$scenario", name=~"$name"'


class Board:
    """Places panels left to right, 24 columns wide, and wraps."""

    def __init__(self, uid, title, description, tags, variables=None, refresh="5s", time_from="now-15m"):
        self.d = {
            "uid": uid,
            "title": title,
            "description": description,
            "tags": tags,
            "schemaVersion": 41,
            "version": 1,
            "editable": True,
            "graphTooltip": 1,
            "refresh": refresh,
            "time": {"from": time_from, "to": "now"},
            "timepicker": {"refresh_intervals": ["5s", "10s", "30s", "1m"]},
            "templating": {"list": variables or []},
            "annotations": {
                "list": [
                    {
                        "builtIn": 1,
                        "datasource": {"type": "grafana", "uid": "-- Grafana --"},
                        "enable": True,
                        "hide": True,
                        "iconColor": "rgba(0, 211, 255, 1)",
                        "name": "Annotations & Alerts",
                        "type": "dashboard",
                    },
                    {
                        # Lesson 14.7: k6 posts annotations tagged "k6" from
                        # setup() and teardown(). Every dashboard shows them.
                        "datasource": {"type": "grafana", "uid": "-- Grafana --"},
                        "enable": True,
                        "iconColor": "#F2CC0C",
                        "name": "k6 test runs",
                        "target": {"type": "tags", "tags": ["k6"], "matchAny": True, "limit": 200},
                    },
                ]
            },
            "links": [
                {"title": "k6 course dashboards", "type": "dashboards", "tags": ["k6-course"], "asDropdown": True, "icon": "external link"}
            ],
            "panels": [],
        }
        self.x = 0
        self.y = 0
        self.row_h = 0
        self.id = 0

    def _place(self, w, h):
        if self.x + w > 24:
            self.x = 0
            self.y += self.row_h
            self.row_h = 0
        pos = {"x": self.x, "y": self.y, "w": w, "h": h}
        self.x += w
        self.row_h = max(self.row_h, h)
        self.id += 1
        return pos

    def row(self, title):
        self.x = 0
        self.y += self.row_h
        self.row_h = 0
        self.id += 1
        self.d["panels"].append(
            {"type": "row", "title": title, "collapsed": False, "id": self.id, "gridPos": {"x": 0, "y": self.y, "w": 24, "h": 1}, "panels": []}
        )
        self.y += 1

    def _targets(self, queries, ds=PROM, instant=False, exemplar=False, fmt=None):
        out = []
        for i, q in enumerate(queries):
            expr, legend = q if isinstance(q, tuple) else (q, "")
            t = {"refId": chr(65 + i), "datasource": ds, "expr": expr, "legendFormat": legend or "__auto"}
            if ds is PROM:
                t["editorMode"] = "code"
                t["range"] = not instant
                t["instant"] = instant
                if exemplar:
                    t["exemplar"] = True
                if fmt:
                    t["format"] = fmt
            out.append(t)
        return out

    def ts(self, title, queries, unit="short", w=12, h=8, desc="", stack=False, exemplar=False, legend_calcs=("mean", "max"),
           maxv=None, minv=0, bars=False, min_interval=None, fill=10, thresholds=None):
        custom = {
            "drawStyle": "bars" if bars else "line",
            "lineWidth": 1.5,
            "fillOpacity": 60 if stack or bars else fill,
            "showPoints": "never",
            "spanNulls": False,
            "stacking": {"mode": "normal" if stack else "none", "group": "A"},
        }
        defaults = {"unit": unit, "custom": custom, "min": minv}
        if maxv is not None:
            defaults["max"] = maxv
        if thresholds:
            custom["thresholdsStyle"] = {"mode": "line"}
            defaults["thresholds"] = {"mode": "absolute", "steps": [{"color": "green", "value": None}] + [{"color": c, "value": v} for v, c in thresholds]}
        p = {
            "type": "timeseries",
            "title": title,
            "description": desc,
            "id": None,
            "datasource": PROM,
            "gridPos": self._place(w, h),
            "targets": self._targets(queries, exemplar=exemplar),
            "fieldConfig": {"defaults": defaults, "overrides": []},
            "options": {
                "legend": {"displayMode": "table", "placement": "bottom", "showLegend": True, "calcs": list(legend_calcs)},
                "tooltip": {"mode": "multi", "sort": "desc"},
            },
        }
        if min_interval:
            p["interval"] = min_interval
        p["id"] = self.id
        self.d["panels"].append(p)
        return p

    def stat(self, title, expr, unit="short", w=4, h=4, desc="", thresholds=None, decimals=None, color_mode="value", text_mode="auto", graph=False, mappings=None, legend=""):
        steps = [{"color": "green", "value": None}] + [{"color": c, "value": v} for v, c in (thresholds or [])]
        defaults = {"unit": unit, "thresholds": {"mode": "absolute", "steps": steps}, "noValue": "no data"}
        if decimals is not None:
            defaults["decimals"] = decimals
        if mappings:
            defaults["mappings"] = mappings
        p = {
            "type": "stat",
            "title": title,
            "description": desc,
            "datasource": PROM,
            "gridPos": self._place(w, h),
            "targets": self._targets([(expr, legend)], instant=not graph),
            "fieldConfig": {"defaults": defaults, "overrides": []},
            "options": {
                "reduceOptions": {"calcs": ["lastNotNull"], "fields": "", "values": False},
                "colorMode": color_mode,
                "graphMode": "area" if graph else "none",
                "textMode": text_mode,
                "justifyMode": "auto",
            },
        }
        p["id"] = self.id
        self.d["panels"].append(p)
        return p

    def table(self, title, queries, w=12, h=8, desc="", units=None, hide=("Time",), rename=None, sort_by=None):
        overrides = []
        for col, unit in (units or {}).items():
            overrides.append({"matcher": {"id": "byName", "options": col}, "properties": [{"id": "unit", "value": unit}]})
        targets = self._targets(queries, instant=True, fmt="table")
        transforms = []
        if len(queries) > 1:
            transforms.append({"id": "merge", "options": {}})
        transforms.append({"id": "organize", "options": {"excludeByName": {c: True for c in hide}, "renameByName": rename or {}}})
        opts = {"showHeader": True, "cellHeight": "sm"}
        if sort_by:
            opts["sortBy"] = [{"displayName": sort_by, "desc": True}]
        p = {
            "type": "table",
            "title": title,
            "description": desc,
            "datasource": PROM,
            "gridPos": self._place(w, h),
            "targets": targets,
            "transformations": transforms,
            "fieldConfig": {"defaults": {"custom": {"align": "auto"}}, "overrides": overrides},
            "options": opts,
        }
        p["id"] = self.id
        self.d["panels"].append(p)
        return p

    def heatmap(self, title, expr, w=24, h=8, desc="", unit="ms"):
        p = {
            "type": "heatmap",
            "title": title,
            "description": desc,
            "datasource": PROM,
            "gridPos": self._place(w, h),
            "targets": self._targets([(expr, "")], fmt="heatmap"),
            "options": {
                "calculate": False,
                "yAxis": {"unit": unit},
                "color": {"mode": "scheme", "scheme": "Turbo", "steps": 64},
                "cellGap": 1,
                "tooltip": {"mode": "single", "yHistogram": True},
                "legend": {"show": True},
            },
        }
        p["id"] = self.id
        self.d["panels"].append(p)
        return p

    def logs(self, title, expr, w=24, h=9, desc=""):
        p = {
            "type": "logs",
            "title": title,
            "description": desc,
            "datasource": LOKI,
            "gridPos": self._place(w, h),
            "targets": [{"refId": "A", "datasource": LOKI, "expr": expr, "queryType": "range", "maxLines": 200}],
            "options": {"showTime": True, "wrapLogMessage": True, "enableLogDetails": True, "sortOrder": "Descending", "dedupStrategy": "none", "prettifyLogMessage": False},
        }
        p["id"] = self.id
        self.d["panels"].append(p)
        return p

    def text(self, content, w=24, h=3, title=""):
        p = {"type": "text", "title": title, "gridPos": self._place(w, h), "options": {"mode": "markdown", "content": content}}
        p["id"] = self.id
        self.d["panels"].append(p)
        return p

    def save(self, name):
        path = os.path.join(OUT, name)
        with open(path, "w") as f:
            json.dump(self.d, f, indent=2)
            f.write("\n")
        print(f"wrote {name}: {len([p for p in self.d['panels'] if p['type'] != 'row'])} panels")


def var_query(name, label, query, multi=False, include_all=False, sort=1, refresh=2):
    v = {
        "name": name,
        "label": label,
        "type": "query",
        "datasource": PROM,
        "query": {"query": query, "refId": "v"},
        "definition": query,
        "refresh": refresh,
        "sort": sort,
        "multi": multi,
        "includeAll": include_all,
    }
    if include_all:
        v["allValue"] = ".*"
        v["current"] = {"text": "All", "value": "$__all"}
    return v


def quantile(q, metric, sel, by="", window="$__rate_interval"):
    """Percentile that works for BOTH histogram kinds.

    Left side: native histogram (k6 run with exponential histograms).
    Right side: classic buckets (the default k6 OTel output).
    Whichever kind the run sent gives the answer; the other side is empty.
    """
    by_native = f" by ({by})" if by else ""
    by_classic = f" by (le, {by})" if by else " by (le)"
    return (
        f"histogram_quantile({q}, sum{by_native} (rate({metric}{{{sel}}}[{window}])))"
        f" or histogram_quantile({q}, sum{by_classic} (rate({metric}_bucket{{{sel}}}[{window}])))"
    )


def average(metric, sel, window="$__rate_interval"):
    return (
        f"histogram_avg(sum(rate({metric}{{{sel}}}[{window}])))"
        f" or sum(rate({metric}_sum{{{sel}}}[{window}])) / sum(rate({metric}_count{{{sel}}}[{window}]))"
    )


# --------------------------------------------------------------------------
# 1. k6 test run
# --------------------------------------------------------------------------
def k6_test_run():
    b = Board(
        "k6-test-run",
        "k6 test run",
        "What the load generator measured, for one test run. Pick the run with the testid variable. "
        "Data arrives through k6 --out opentelemetry -> Alloy -> Prometheus.",
        ["k6-course", "k6"],
        [
            var_query("testid", "Test run (testid)", "label_values(k6_vus, testid)", sort=2),
            var_query("scenario", "Scenario", 'label_values(k6_iterations_total{testid=~"$testid"}, scenario)', multi=True, include_all=True),
            var_query("name", "Request name", 'label_values(k6_http_reqs_total{testid=~"$testid", scenario=~"$scenario"}, name)', multi=True, include_all=True),
        ],
    )
    D = "k6_http_req_duration_milliseconds"

    b.row("The run in six numbers")
    b.stat("HTTP requests", f"sum(max_over_time(k6_http_reqs_total{{{K6N}}}[$__range]))", w=4, desc="Total requests k6 sent in the selected time range.")
    b.stat("Peak requests/s", f"max_over_time(sum(rate(k6_http_reqs_total{{{K6N}}}[30s]))[$__range:10s])", unit="reqps", w=4, decimals=1)
    b.stat(
        "Failed requests",
        f"100 * (sum(max_over_time(k6_http_req_failed_total{{{K6N}, condition=\"nonzero\"}}[$__range])) or vector(0)) / sum(max_over_time(k6_http_req_failed_total{{{K6N}}}[$__range]))",
        unit="percent", w=4, decimals=2, thresholds=[(0.1, "orange"), (1, "red")],
        desc="http_req_failed. k6 sends a Rate metric as ONE counter with a label condition=nonzero (failed) or zero (ok).",
    )
    b.stat(
        "p95 duration (whole range)",
        f"histogram_quantile(0.95, sum(increase({D}{{{K6N}}}[$__range]))) or histogram_quantile(0.95, sum by (le) (increase({D}_bucket{{{K6N}}}[$__range])))",
        unit="ms", w=4, decimals=1, desc="Compare with the p(95) in the k6 end-of-test summary. With classic buckets it is only a rough match; with native histograms it is close.",
    )
    b.stat("Peak VUs", f"max(max_over_time(k6_vus{{{K6}}}[$__range]))", w=4)
    b.stat(
        "Checks passed",
        f"100 * (sum(max_over_time(k6_checks_total{{{K6S}, condition=\"nonzero\"}}[$__range])) or vector(0)) / sum(max_over_time(k6_checks_total{{{K6S}}}[$__range]))",
        unit="percent", w=4, decimals=2, thresholds=[(0, "red"), (99, "orange"), (100, "green")],
    )

    b.row("Load: how hard did we push")
    b.ts("Virtual users", [(f"max(max_over_time(k6_vus{{{K6}}}[$__interval]))", "VUs"), (f"max(max_over_time(k6_vus_max{{{K6}}}[$__interval]))", "VUs max (allocated)")],
         w=8, min_interval="15s", desc="max_over_time on purpose: a plain k6_vus query keeps showing the last value for 5 minutes after the test ended.")
    b.ts("Requests per second, by scenario", [(f"sum by (scenario) (rate(k6_http_reqs_total{{{K6N}}}[$__rate_interval]))", "{{scenario}}")], unit="reqps", w=8, stack=True)
    b.ts("Iterations per second, and dropped", [
        (f"sum by (scenario) (rate(k6_iterations_total{{{K6S}}}[$__rate_interval]))", "{{scenario}} iterations/s"),
        (f"sum by (scenario) (rate(k6_dropped_iterations_total{{{K6S}}}[$__rate_interval]))", "{{scenario}} DROPPED/s"),
    ], unit="ops", w=8, desc="Dropped iterations mean an arrival-rate scenario could not start work on time: the generator or the VU pool is too small.")

    b.row("Errors")
    b.ts("Failed requests %", [
        (f"100 * (sum(rate(k6_http_req_failed_total{{{K6N}, condition=\"nonzero\"}}[$__rate_interval])) or vector(0)) / sum(rate(k6_http_req_failed_total{{{K6N}}}[$__rate_interval]))", "failed %"),
    ], unit="percent", w=8, thresholds=[(1, "red")])
    b.ts("Requests per second, by status", [(f"sum by (status) (rate(k6_http_reqs_total{{{K6N}}}[$__rate_interval]))", "{{status}}")], unit="reqps", w=8, stack=True,
         desc="status=0 means no HTTP answer at all: timeout, refused connection, DNS.")
    b.ts("Failing checks per second", [(f"sum by (check) (rate(k6_checks_total{{{K6S}, condition=\"zero\"}}[$__rate_interval]))", "{{check}}")], unit="ops", w=8)

    b.row("Response time")
    b.ts("http_req_duration percentiles", [
        (quantile(0.50, D, K6N), "p50"),
        (quantile(0.90, D, K6N), "p90"),
        (quantile(0.95, D, K6N), "p95"),
        (quantile(0.99, D, K6N), "p99"),
    ], unit="ms", w=12, desc="Each query has two halves joined by 'or': native histogram first, classic buckets second.")
    b.ts("p95 by scenario", [(quantile(0.95, D, K6N, by="scenario"), "{{scenario}}")], unit="ms", w=12)
    b.ts("p95 by request name", [(quantile(0.95, D, K6N, by="name"), "{{name}}")], unit="ms", w=12,
         desc="Uses the name tag. Give every request a name, or every URL with an id in it becomes its own line.")
    b.ts("Where the time goes (average per phase)", [
        (average("k6_http_req_blocked_milliseconds", K6N), "blocked (waiting for a free connection)"),
        (average("k6_http_req_connecting_milliseconds", K6N), "connecting (TCP)"),
        (average("k6_http_req_tls_handshaking_milliseconds", K6N), "TLS handshake"),
        (average("k6_http_req_sending_milliseconds", K6N), "sending"),
        (average("k6_http_req_waiting_milliseconds", K6N), "waiting (server think time, TTFB)"),
        (average("k6_http_req_receiving_milliseconds", K6N), "receiving"),
    ], unit="ms", w=12, stack=True)
    b.heatmap("Latency heatmap (needs native histograms)", f"sum(rate({D}{{{K6N}}}[$__rate_interval]))",
              desc="Empty for a run with classic buckets. Run k6 with OTEL_EXPORTER_OTLP_METRICS_DEFAULT_HISTOGRAM_AGGREGATION=base2_exponential_bucket_histogram (lesson 14.5).")

    b.row("Per request")
    b.table("Requests by name (selected time range)", [
        (f"sum by (name) (max_over_time(k6_http_reqs_total{{{K6N}}}[$__range]))", ""),
        (f"sum by (name) (max_over_time(k6_http_req_failed_total{{{K6N}, condition=\"nonzero\"}}[$__range]))", ""),
        (f"histogram_quantile(0.50, sum by (name) (increase({D}{{{K6N}}}[$__range]))) or histogram_quantile(0.50, sum by (le, name) (increase({D}_bucket{{{K6N}}}[$__range])))", ""),
        (f"histogram_quantile(0.95, sum by (name) (increase({D}{{{K6N}}}[$__range]))) or histogram_quantile(0.95, sum by (le, name) (increase({D}_bucket{{{K6N}}}[$__range])))", ""),
        (f"histogram_quantile(0.99, sum by (name) (increase({D}{{{K6N}}}[$__range]))) or histogram_quantile(0.99, sum by (le, name) (increase({D}_bucket{{{K6N}}}[$__range])))", ""),
    ], w=16, h=9, units={"p50": "ms", "p95": "ms", "p99": "ms"},
        rename={"Value #A": "requests", "Value #B": "failed", "Value #C": "p50", "Value #D": "p95", "Value #E": "p99"}, sort_by="p95")
    b.ts("Network", [
        (f"sum(rate(k6_data_sent_bytes_total{{{K6S}}}[$__rate_interval]))", "sent"),
        (f"sum(rate(k6_data_received_bytes_total{{{K6S}}}[$__rate_interval]))", "received"),
    ], unit="Bps", w=8, h=9)
    b.save("k6-test-run.json")


# --------------------------------------------------------------------------
# 2. SlowShop service
# --------------------------------------------------------------------------
def slowshop_service():
    OT = 'service_name="slowshop", http_route=~"$route", http_route!~"/actuator.*"'
    ACT = 'job="slowshop-actuator", instance=~"$instance"'
    H = "http_server_request_duration_seconds"
    b = Board(
        "slowshop-service",
        "SlowShop service",
        "The server's own view: RED (rate, errors, duration) from the OpenTelemetry Java agent, then the "
        "resources behind it (JVM, connection pool, Tomcat threads) from Spring's Micrometer metrics.",
        ["k6-course", "slowshop"],
        [
            var_query("route", "Route", 'label_values(http_server_request_duration_seconds_count{service_name="slowshop", http_route!~"/actuator.*"}, http_route)', multi=True, include_all=True),
            var_query("instance", "Instance (JVM, pool, Tomcat panels)", 'label_values(hikaricp_connections_max{job="slowshop-actuator"}, instance)', multi=True, include_all=True),
        ],
    )
    b.row("RED: Rate, Errors, Duration (what users feel)")
    b.stat("Requests/s", f"sum(rate({H}_count{{{OT}}}[1m]))", unit="reqps", w=4, decimals=1, graph=True)
    b.stat("Errors (5xx) %", f"100 * (sum(rate({H}_count{{{OT}, http_response_status_code=~\"5..\"}}[1m])) or vector(0)) / sum(rate({H}_count{{{OT}}}[1m]))",
           unit="percent", w=4, decimals=2, thresholds=[(0.1, "orange"), (1, "red")], graph=True)
    b.stat("p95 duration", f"histogram_quantile(0.95, sum by (le) (rate({H}_bucket{{{OT}}}[1m])))", unit="s", w=4, decimals=3, thresholds=[(0.5, "orange"), (1, "red")], graph=True)
    b.stat("Faults switched ON", f"sum(slowshop_fault_enabled{{{ACT}}})", w=4, thresholds=[(1, "red")],
           desc="SlowShop's planted faults (PUT /admin/faults/{name}). 0 means the app is healthy by design.")
    b.stat("DB pool in use", f"sum(hikaricp_connections_active{{{ACT}}}) / sum(hikaricp_connections_max{{{ACT}}})", unit="percentunit", w=4, thresholds=[(0.8, "orange"), (0.95, "red")], graph=True)
    b.stat("Tomcat threads busy", f"sum(tomcat_threads_busy_threads{{{ACT}}}) / sum(tomcat_threads_config_max_threads{{{ACT}}})", unit="percentunit", w=4, thresholds=[(0.8, "orange"), (0.95, "red")], graph=True)

    b.ts("Rate: requests per second by route", [(f"sum by (http_route) (rate({H}_count{{{OT}}}[$__rate_interval]))", "{{http_route}}")], unit="reqps", w=8, stack=True)
    b.ts("Errors: responses per second by status", [(f"sum by (http_response_status_code) (rate({H}_count{{{OT}}}[$__rate_interval]))", "{{http_response_status_code}}")], unit="reqps", w=8, stack=True)
    b.ts("Duration: percentiles (dots are exemplars: click one to open its trace)", [
        (f"histogram_quantile(0.50, sum by (le) (rate({H}_bucket{{{OT}}}[$__rate_interval])))", "p50"),
        (f"histogram_quantile(0.95, sum by (le) (rate({H}_bucket{{{OT}}}[$__rate_interval])))", "p95"),
        (f"histogram_quantile(0.99, sum by (le) (rate({H}_bucket{{{OT}}}[$__rate_interval])))", "p99"),
    ], unit="s", w=8, exemplar=True, desc="Exemplars: the Java agent attaches the trace id of a real request to the histogram bucket it fell in.")
    b.ts("p95 duration by route", [(f"histogram_quantile(0.95, sum by (le, http_route) (rate({H}_bucket{{{OT}}}[$__rate_interval])))", "{{http_route}}")], unit="s", w=12, exemplar=True)
    b.ts("Faults switched on", [(f"slowshop_fault_enabled{{{ACT}}} > 0", "{{fault}} ({{instance}})")], w=12, maxv=1.2, bars=True, legend_calcs=("lastNotNull",),
         desc="Lines appear only while a fault is ON.")

    b.row("USE for the JVM: Utilisation, Saturation, Errors")
    b.ts("CPU", [(f"process_cpu_usage{{{ACT}}}", "JVM process"), (f"system_cpu_usage{{{ACT}}}", "whole machine (as the JVM sees it)")], unit="percentunit", w=8, maxv=1)
    b.ts("Heap", [
        (f'sum(jvm_memory_used_bytes{{{ACT}, area="heap"}})', "used"),
        (f'sum(jvm_memory_committed_bytes{{{ACT}, area="heap"}})', "committed"),
        (f'sum(jvm_memory_max_bytes{{{ACT}, area="heap"}})', "max (-Xmx)"),
        (f"sum(jvm_gc_live_data_size_bytes{{{ACT}}})", "live after GC (the leak line)"),
    ], unit="bytes", w=8, desc="A saw-tooth is healthy. 'live after GC' climbing run after run is a memory leak.")
    b.ts("GC pause time per second", [(f"sum by (cause) (rate(jvm_gc_pause_seconds_sum{{{ACT}}}[$__rate_interval]))", "{{cause}}")], unit="s", w=8, stack=True,
         desc="Seconds paused per second of wall clock. 0.05 = the app stood still 5% of the time.")
    b.ts("Threads by state", [(f"jvm_threads_states_threads{{{ACT}}}", "{{state}}")], w=8, stack=True, desc="Many 'blocked' threads = lock contention. Many 'timed-waiting' = waiting on a pool or a slow call.")
    b.ts("Allocation rate", [(f"rate(jvm_gc_memory_allocated_bytes_total{{{ACT}}}[$__rate_interval])", "allocated")], unit="Bps", w=8)
    b.ts("Log events per second by level", [(f"sum by (level) (rate(logback_events_total{{{ACT}}}[$__rate_interval]))", "{{level}}")], unit="ops", w=8)

    b.row("Database connection pool (HikariCP)")
    b.ts("Connections", [
        (f"hikaricp_connections_active{{{ACT}}}", "active (in use)"),
        (f"hikaricp_connections_idle{{{ACT}}}", "idle"),
        (f"hikaricp_connections_pending{{{ACT}}}", "PENDING (threads waiting for a connection)"),
        (f"hikaricp_connections_max{{{ACT}}}", "max"),
    ], w=8, desc="Pending above 0 for more than a moment = the pool is the queue. That is saturation.")
    b.ts("Time to get a connection, and time it is held (average)", [
        (f"rate(hikaricp_connections_acquire_seconds_sum{{{ACT}}}[$__rate_interval]) / rate(hikaricp_connections_acquire_seconds_count{{{ACT}}}[$__rate_interval])", "acquire (wait)"),
        (f"rate(hikaricp_connections_usage_seconds_sum{{{ACT}}}[$__rate_interval]) / rate(hikaricp_connections_usage_seconds_count{{{ACT}}}[$__rate_interval])", "usage (held)"),
    ], unit="s", w=8)
    b.ts("Connection timeouts per second", [(f"rate(hikaricp_connections_timeout_total{{{ACT}}}[$__rate_interval])", "timeouts")], unit="ops", w=8,
         desc="A request waited 3 s for a connection and gave up. Users see a 5xx.")

    b.row("Tomcat (the HTTP worker threads)")
    b.ts("Worker threads", [
        (f"tomcat_threads_busy_threads{{{ACT}}}", "busy"),
        (f"tomcat_threads_current_threads{{{ACT}}}", "current"),
        (f"tomcat_threads_config_max_threads{{{ACT}}}", "max"),
    ], w=8)
    b.ts("Open connections", [
        (f"tomcat_connections_current_connections{{{ACT}}}", "current"),
        (f"tomcat_connections_keepalive_current_connections{{{ACT}}}", "keep-alive"),
    ], w=8)
    b.ts("Spring task executor", [
        (f"executor_active_threads{{{ACT}}}", "{{name}} active"),
        (f"executor_queued_tasks{{{ACT}}}", "{{name}} queued"),
    ], w=8, desc="Only executors Spring manages are exported. The 2-thread 'pricing-worker' pool behind the thread_starve fault is created by hand in the code, so it has NO metric: find it with a trace gap and a thread dump.")

    b.row("What SlowShop calls: supplier, Redis, SQL")
    b.ts("Outgoing HTTP (supplier) p95", [
        ('histogram_quantile(0.95, sum by (le, server_address) (rate(http_client_request_duration_seconds_bucket{service_name="slowshop"}[$__rate_interval])))', "{{server_address}} p95"),
    ], unit="s", w=8, exemplar=True)
    b.ts("Redis commands per second", [(f"sum by (command) (rate(lettuce_command_completion_seconds_count{{{ACT}}}[$__rate_interval]))", "{{command}}")], unit="ops", w=8, stack=True)
    b.ts("Slowest span names (p95, from traces)", [
        ('topk(8, histogram_quantile(0.95, sum by (le, span_name) (rate(traces_spanmetrics_latency_bucket{service="slowshop"}[$__rate_interval]))))', "{{span_name}}"),
    ], unit="s", w=8, exemplar=True, desc="Tempo turns every span into a metric. This is the bridge from 'slow' to 'which step is slow'.")
    b.row("Logs")
    b.logs("SlowShop warnings and errors", '{service_name="slowshop"} | detected_level=~"warn|error"')
    b.save("slowshop-service.json")


# --------------------------------------------------------------------------
# 3. Database (Postgres)
# --------------------------------------------------------------------------
def database():
    DB = 'job="postgres", datname=~"$db"'
    b = Board(
        "database-postgres",
        "Database (Postgres)",
        "SlowShop's Postgres through postgres_exporter. Ask three things: is it busy, is it waiting, is it doing wasteful work.",
        ["k6-course", "database"],
        [var_query("db", "Database", 'label_values(pg_stat_database_xact_commit{job="postgres", datname!~"template.*|postgres"}, datname)', multi=False)],
    )
    b.row("Is it up, is it busy")
    b.stat("Postgres up", 'pg_up{job="postgres"}', w=3, thresholds=[(0, "red"), (1, "green")], mappings=[{"type": "value", "options": {"0": {"text": "DOWN"}, "1": {"text": "UP"}}}])
    b.stat("Connections used", f'sum(pg_stat_database_numbackends{{{DB}}}) / max(pg_settings_max_connections{{job="postgres"}})', unit="percentunit", w=4, thresholds=[(0.8, "orange"), (0.95, "red")], graph=True)
    b.stat("Transactions/s", f"sum(rate(pg_stat_database_xact_commit{{{DB}}}[1m])) + sum(rate(pg_stat_database_xact_rollback{{{DB}}}[1m]))", unit="ops", w=4, decimals=0, graph=True)
    b.stat("Cache hit ratio", f"sum(rate(pg_stat_database_blks_hit{{{DB}}}[5m])) / (sum(rate(pg_stat_database_blks_hit{{{DB}}}[5m])) + sum(rate(pg_stat_database_blks_read{{{DB}}}[5m])))",
           unit="percentunit", w=4, decimals=3, thresholds=[(0, "red"), (0.9, "orange"), (0.99, "green")])
    b.stat("Longest open transaction", f"max(pg_stat_activity_max_tx_duration{{{DB}}})", unit="s", w=4, thresholds=[(5, "orange"), (30, "red")], graph=True)
    b.stat("Database size", f"pg_database_size_bytes{{{DB}}}", unit="bytes", w=5)

    b.ts("Connections by state", [(f"sum by (state) (pg_stat_activity_count{{{DB}}})", "{{state}}"), ('max(pg_settings_max_connections{job="postgres"})', "max_connections")], w=8,
         desc="'active' = running a query right now. 'idle in transaction' = holding locks while the app does something else.")
    b.ts("Transactions per second", [(f"rate(pg_stat_database_xact_commit{{{DB}}}[$__rate_interval])", "commit"), (f"rate(pg_stat_database_xact_rollback{{{DB}}}[$__rate_interval])", "rollback")], unit="ops", w=8)
    b.ts("Rows per second", [
        (f"rate(pg_stat_database_tup_returned{{{DB}}}[$__rate_interval])", "returned (rows READ by scans)"),
        (f"rate(pg_stat_database_tup_fetched{{{DB}}}[$__rate_interval])", "fetched (rows actually used)"),
        (f"rate(pg_stat_database_tup_inserted{{{DB}}}[$__rate_interval])", "inserted"),
        (f"rate(pg_stat_database_tup_updated{{{DB}}}[$__rate_interval])", "updated"),
    ], unit="rowsps", w=8, desc="returned far above fetched = the database reads many rows to give back few. Typical of a missing index.")

    b.row("Wasteful work: scans without an index")
    b.ts("Sequential scans per second, by table", [('topk(8, rate(pg_stat_user_tables_seq_scan{job="postgres", datname=~"$db"}[$__rate_interval]))', "{{relname}}")], unit="ops", w=8)
    b.ts("Rows read by sequential scans per second, by table", [('topk(8, rate(pg_stat_user_tables_seq_tup_read{job="postgres", datname=~"$db"}[$__rate_interval]))', "{{relname}}")], unit="rowsps", w=8,
         desc="The missing_index fault shows up here: one table, millions of rows per second.")
    b.ts("Index scans per second, by table", [('topk(8, rate(pg_stat_user_tables_idx_scan{job="postgres", datname=~"$db"}[$__rate_interval]))', "{{relname}}")], unit="ops", w=8)

    b.row("Waiting: locks, long transactions, temp files")
    b.ts("Locks by mode", [(f"sum by (mode) (pg_locks_count{{{DB}}}) > 0", "{{mode}}")], w=8)
    b.ts("Longest transaction", [(f"max by (state) (pg_stat_activity_max_tx_duration{{{DB}}})", "{{state}}")], unit="s", w=8)
    b.ts("Deadlocks and temp files per second", [(f"rate(pg_stat_database_deadlocks{{{DB}}}[$__rate_interval])", "deadlocks"), (f"rate(pg_stat_database_temp_files{{{DB}}}[$__rate_interval])", "temp files (sorts that did not fit in memory)")], unit="ops", w=8)

    b.row("Which statements cost the most (pg_stat_statements)")
    b.ts("Top statements by time spent per second", [('topk(8, rate(pg_stat_statements_seconds_total{job="postgres", datname=~"$db"}[$__rate_interval]))', "queryid {{queryid}}")], unit="s", w=12,
         desc="Seconds of database time per second. Take the queryid to psql: SELECT query FROM pg_stat_statements WHERE queryid = ... (lesson 15.10).")
    b.ts("Top statements by calls per second", [('topk(8, rate(pg_stat_statements_calls_total{job="postgres", datname=~"$db"}[$__rate_interval]))', "queryid {{queryid}}")], unit="ops", w=12,
         desc="The n_plus_one fault shows up here: one cheap statement called thousands of times per second.")
    b.table("Statements in the selected range", [
        ('topk(15, sum by (queryid) (increase(pg_stat_statements_seconds_total{job="postgres", datname=~"$db"}[$__range])))', ""),
        ('sum by (queryid) (increase(pg_stat_statements_calls_total{job="postgres", datname=~"$db"}[$__range]))', ""),
        ('sum by (queryid) (increase(pg_stat_statements_rows_total{job="postgres", datname=~"$db"}[$__range]))', ""),
    ], w=24, h=9, units={"total time": "s"}, rename={"Value #A": "total time", "Value #B": "calls", "Value #C": "rows"}, sort_by="total time")
    b.save("database-postgres.json")


# --------------------------------------------------------------------------
# 4. Redis
# --------------------------------------------------------------------------
def redis():
    R = 'job="redis"'
    b = Board("redis", "Redis", "SlowShop's Redis through redis_exporter: is the cache working, and is it fast.", ["k6-course", "redis"])
    b.row("Is the cache working")
    b.stat("Redis up", f"redis_up{{{R}}}", w=3, thresholds=[(0, "red"), (1, "green")], mappings=[{"type": "value", "options": {"0": {"text": "DOWN"}, "1": {"text": "UP"}}}])
    b.stat("Commands/s", f"rate(redis_commands_processed_total{{{R}}}[1m])", unit="ops", w=4, decimals=0, graph=True)
    b.stat("Cache hit ratio (5 min)", f"rate(redis_keyspace_hits_total{{{R}}}[5m]) / (rate(redis_keyspace_hits_total{{{R}}}[5m]) + rate(redis_keyspace_misses_total{{{R}}}[5m]))",
           unit="percentunit", w=5, decimals=3, thresholds=[(0, "red"), (0.5, "orange"), (0.9, "green")])
    b.stat("Keys", f"sum(redis_db_keys{{{R}}})", w=4)
    b.stat("Memory used", f"redis_memory_used_bytes{{{R}}}", unit="bytes", w=4)
    b.stat("Connected clients", f"redis_connected_clients{{{R}}}", w=4, graph=True)

    b.ts("Hits and misses per second", [(f"rate(redis_keyspace_hits_total{{{R}}}[$__rate_interval])", "hits"), (f"rate(redis_keyspace_misses_total{{{R}}}[$__rate_interval])", "misses")], unit="ops", w=8,
         desc="cache_stampede: every few seconds the key expires, misses jump, and every request recomputes the same value at once.")
    b.ts("Commands per second, by command", [(f"sum by (cmd) (rate(redis_commands_total{{{R}}}[$__rate_interval]))", "{{cmd}}")], unit="ops", w=8, stack=True)
    b.ts("Average time per command", [(f"sum by (cmd) (rate(redis_commands_duration_seconds_total{{{R}}}[$__rate_interval])) / sum by (cmd) (rate(redis_commands_total{{{R}}}[$__rate_interval]))", "{{cmd}}")], unit="s", w=8,
         desc="Time inside Redis only. Network time is not in here; compare with the Redis spans in a trace.")
    b.row("Resources")
    b.ts("Memory", [(f"redis_memory_used_bytes{{{R}}}", "used"), (f"redis_memory_used_rss_bytes{{{R}}}", "rss"), (f"redis_memory_max_bytes{{{R}}} > 0", "maxmemory")], unit="bytes", w=8)
    b.ts("Keys: total, expired, evicted", [
        (f"sum(redis_db_keys{{{R}}})", "keys"),
        (f"rate(redis_expired_keys_total{{{R}}}[$__rate_interval])", "expired/s"),
        (f"rate(redis_evicted_keys_total{{{R}}}[$__rate_interval])", "evicted/s"),
    ], w=8)
    b.ts("Clients and network", [
        (f"redis_connected_clients{{{R}}}", "connected clients"),
        (f"redis_blocked_clients{{{R}}}", "blocked clients"),
        (f"rate(redis_net_input_bytes_total{{{R}}}[$__rate_interval]) / 1024", "in KB/s"),
        (f"rate(redis_net_output_bytes_total{{{R}}}[$__rate_interval]) / 1024", "out KB/s"),
    ], w=8)
    b.save("redis.json")


# --------------------------------------------------------------------------
# 5. Host and containers
# --------------------------------------------------------------------------
def host():
    N = 'job="node"'
    C = 'job="cadvisor", name=~"$container"'
    b = Board(
        "host-containers",
        "Host and containers",
        "USE for the machine (node_exporter) and for each container (cAdvisor).",
        ["k6-course", "host"],
        [var_query("container", "Container", 'label_values(container_cpu_usage_seconds_total{job="cadvisor", name!=""}, name)', multi=True, include_all=True)],
    )
    b.row("The machine")
    b.stat("CPU used", f'1 - avg(rate(node_cpu_seconds_total{{{N}, mode="idle"}}[1m]))', unit="percentunit", w=4, thresholds=[(0.7, "orange"), (0.9, "red")], graph=True)
    b.stat("Load (1 min) per core", f'node_load1{{{N}}} / scalar(count(node_cpu_seconds_total{{{N}, mode="idle"}}))', w=4, decimals=2, thresholds=[(0.7, "orange"), (1, "red")],
           desc="Above 1.0 there is more runnable work than cores: saturation.")
    b.stat("Memory used", f"1 - node_memory_MemAvailable_bytes{{{N}}} / node_memory_MemTotal_bytes{{{N}}}", unit="percentunit", w=4, thresholds=[(0.8, "orange"), (0.95, "red")], graph=True)
    b.stat("Disk used (/)", f'1 - node_filesystem_avail_bytes{{{N}, mountpoint="/"}} / node_filesystem_size_bytes{{{N}, mountpoint="/"}}', unit="percentunit", w=4, thresholds=[(0.8, "orange"), (0.95, "red")])
    b.stat("Cores", f'count(node_cpu_seconds_total{{{N}, mode="idle"}})', w=4)
    b.stat("Memory total", f"node_memory_MemTotal_bytes{{{N}}}", unit="bytes", w=4)

    b.ts("CPU by mode", [(f'sum by (mode) (rate(node_cpu_seconds_total{{{N}, mode!="idle"}}[$__rate_interval])) / scalar(count(node_cpu_seconds_total{{{N}, mode="idle"}}))', "{{mode}}")], unit="percentunit", w=8, stack=True, maxv=1,
         desc="user = your code, system = kernel (network, syscalls), iowait = waiting for disk, steal = the cloud took the CPU away.")
    b.ts("Memory", [
        (f"node_memory_MemTotal_bytes{{{N}}} - node_memory_MemAvailable_bytes{{{N}}}", "used"),
        (f"node_memory_Cached_bytes{{{N}}} + node_memory_Buffers_bytes{{{N}}}", "page cache"),
        (f"node_memory_MemTotal_bytes{{{N}}}", "total"),
    ], unit="bytes", w=8)
    b.ts("Load average", [(f"node_load1{{{N}}}", "1 min"), (f"node_load5{{{N}}}", "5 min"), (f'count(node_cpu_seconds_total{{{N}, mode="idle"}})', "cores")], w=8)
    b.ts("Network", [
        (f'sum(rate(node_network_receive_bytes_total{{{N}, device!~"lo|veth.*|br-.*|docker.*"}}[$__rate_interval])) * 8', "receive"),
        (f'sum(rate(node_network_transmit_bytes_total{{{N}, device!~"lo|veth.*|br-.*|docker.*"}}[$__rate_interval])) * 8', "transmit"),
    ], unit="bps", w=8)
    b.ts("Disk: time busy", [(f"rate(node_disk_io_time_seconds_total{{{N}}}[$__rate_interval])", "{{device}}")], unit="percentunit", w=8, maxv=1, desc="1.0 = the disk was busy the whole second.")
    b.ts("Disk: bytes per second", [
        (f"sum(rate(node_disk_read_bytes_total{{{N}}}[$__rate_interval]))", "read"),
        (f"sum(rate(node_disk_written_bytes_total{{{N}}}[$__rate_interval]))", "written"),
    ], unit="Bps", w=8)

    b.row("Containers")
    b.ts("CPU cores used, by container", [(f"sum by (name) (rate(container_cpu_usage_seconds_total{{{C}}}[$__rate_interval]))", "{{name}}")], w=12, stack=True,
         desc="1.0 = one full core. SlowShop is limited to 4 cores in its compose file: a flat line at 4 means it is CPU bound.")
    b.ts("CPU throttled time per second, by container", [(f"sum by (name) (rate(container_cpu_cfs_throttled_seconds_total{{{C}}}[$__rate_interval]))", "{{name}}")], unit="s", w=12,
         desc="The container wanted CPU and the limit said no. Saturation you cannot see in 'CPU used'.")
    b.ts("Memory (working set), by container", [(f"sum by (name) (container_memory_working_set_bytes{{{C}}})", "{{name}}")], unit="bytes", w=12)
    b.ts("Network bits per second, by container", [
        (f"sum by (name) (rate(container_network_receive_bytes_total{{{C}}}[$__rate_interval])) * 8", "{{name}} in"),
        (f"sum by (name) (rate(container_network_transmit_bytes_total{{{C}}}[$__rate_interval])) * 8", "{{name}} out"),
    ], unit="bps", w=12)
    b.save("host-containers.json")


# --------------------------------------------------------------------------
# 6. Load generator health
# --------------------------------------------------------------------------
def loadgen():
    N = 'job="node"'
    P = 'job="process", groupname="k6"'
    b = Board(
        "load-generator-health",
        "Load generator health",
        "Is k6 itself the bottleneck? If the generator runs out of CPU, memory or network, the numbers it reports are wrong.",
        ["k6-course", "k6", "host"],
        [var_query("testid", "Test run (testid)", "label_values(k6_vus, testid)", sort=2, multi=True, include_all=True)],
    )
    b.text(
        "**Rule of thumb.** Keep the k6 process below **80 % of the machine's CPU** and well inside its memory. "
        "Above that, k6 cannot send requests on time and it measures its own delay as response time. "
        "Signs: `dropped_iterations` above 0, a flat request rate while VUs still grow, `http_req_blocked` climbing.",
        h=3,
    )
    b.row("The k6 process")
    b.stat("k6 CPU (cores)", f"sum(rate(namedprocess_namegroup_cpu_seconds_total{{{P}}}[30s]))", w=4, decimals=2, graph=True)
    b.stat("k6 CPU, share of machine", f'sum(rate(namedprocess_namegroup_cpu_seconds_total{{{P}}}[30s])) / count(node_cpu_seconds_total{{{N}, mode="idle"}})', unit="percentunit", w=4, decimals=1,
           thresholds=[(0.6, "orange"), (0.8, "red")], graph=True)
    b.stat("k6 memory (RSS)", f'sum(namedprocess_namegroup_memory_bytes{{{P}, memtype="resident"}})', unit="bytes", w=4, graph=True)
    b.stat("k6 processes", f"sum(namedprocess_namegroup_num_procs{{{P}}})", w=4)
    b.stat("Dropped iterations", f'sum(max_over_time(k6_dropped_iterations_total{{testid=~"$testid"}}[$__range])) or vector(0)', w=4, thresholds=[(1, "red")])
    b.stat("Machine CPU used", f'1 - avg(rate(node_cpu_seconds_total{{{N}, mode="idle"}}[1m]))', unit="percentunit", w=4, thresholds=[(0.7, "orange"), (0.9, "red")], graph=True)

    b.ts("k6 CPU cores used", [
        (f"sum by (mode) (rate(namedprocess_namegroup_cpu_seconds_total{{{P}}}[$__rate_interval]))", "k6 {{mode}}"),
        (f'count(node_cpu_seconds_total{{{N}, mode="idle"}}) * 0.8', "80% of the machine"),
    ], w=8, desc="user = running your JavaScript. system = the kernel sending and receiving packets.")
    b.ts("k6 memory", [
        (f'sum(namedprocess_namegroup_memory_bytes{{{P}, memtype="resident"}})', "resident (RSS)"),
        (f'sum(namedprocess_namegroup_memory_bytes{{{P}, memtype="virtual"}})', "virtual"),
    ], unit="bytes", w=8, desc="Rule of thumb from the k6 docs: 1-5 MB per VU for a simple HTTP script; more with big response bodies or SharedArray misuse.")
    b.ts("k6 threads and open files", [
        (f"sum(namedprocess_namegroup_num_threads{{{P}}})", "threads"),
        (f"sum(namedprocess_namegroup_open_filedesc{{{P}}})", "open file descriptors (sockets)"),
    ], w=8, desc="Every open connection is a file descriptor. Compare with ulimit -n.")

    b.row("What k6 reports while that happens")
    b.ts("VUs and requests per second", [
        ('max(max_over_time(k6_vus{testid=~"$testid"}[$__interval]))', "VUs"),
        ('sum(rate(k6_http_reqs_total{testid=~"$testid"}[$__rate_interval]))', "requests/s"),
    ], w=8, min_interval="15s", desc="Healthy: requests/s follows VUs. Sick generator: VUs keep rising and requests/s goes flat.")
    b.ts("Dropped iterations per second", [('sum by (scenario) (rate(k6_dropped_iterations_total{testid=~"$testid"}[$__rate_interval]))', "{{scenario}}")], unit="ops", w=8)
    b.ts("http_req_blocked (average)", [(average("k6_http_req_blocked_milliseconds", 'testid=~"$testid"'), "blocked")], unit="ms", w=8,
         desc="Time a request waited for a free connection slot before it was even sent. Generator-side queueing.")

    b.row("The machine k6 runs on")
    b.ts("CPU by mode", [(f'sum by (mode) (rate(node_cpu_seconds_total{{{N}, mode!="idle"}}[$__rate_interval])) / scalar(count(node_cpu_seconds_total{{{N}, mode="idle"}}))', "{{mode}}")], unit="percentunit", w=8, stack=True, maxv=1)
    b.ts("Network throughput", [
        (f'sum(rate(node_network_receive_bytes_total{{{N}, device!~"veth.*|br-.*|docker.*"}}[$__rate_interval])) * 8', "receive (incl. loopback)"),
        (f'sum(rate(node_network_transmit_bytes_total{{{N}, device!~"veth.*|br-.*|docker.*"}}[$__rate_interval])) * 8', "transmit (incl. loopback)"),
    ], unit="bps", w=8, desc="On this box k6 and the app talk over loopback, so 'lo' is included.")
    b.ts("TCP: connections and retransmits", [
        (f"node_netstat_Tcp_CurrEstab{{{N}}}", "established connections"),
        (f"rate(node_netstat_Tcp_ActiveOpens{{{N}}}[$__rate_interval])", "new outgoing connections/s"),
        (f"rate(node_netstat_Tcp_RetransSegs{{{N}}}[$__rate_interval])", "retransmitted segments/s"),
    ], w=8, desc="Many new connections per second = keep-alive is not working (or noConnectionReuse is on) and you may run out of ports.")
    b.ts("Sockets in use and waiting to close", [
        (f"node_sockstat_TCP_inuse{{{N}}}", "TCP in use"),
        (f"node_sockstat_TCP_tw{{{N}}}", "TIME_WAIT (ports that cannot be reused yet)"),
    ], w=8)
    b.ts("Other processes on this machine (CPU cores)", [('sum by (groupname) (rate(namedprocess_namegroup_cpu_seconds_total{job="process"}[$__rate_interval]))', "{{groupname}}")], w=8, stack=True,
         desc="In the course k6 and SlowShop share one box. In a real test they must not: they fight for the same CPU.")
    b.ts("Load average vs cores", [(f"node_load1{{{N}}}", "load 1 min"), (f'count(node_cpu_seconds_total{{{N}, mode="idle"}})', "cores")], w=8)
    b.save("load-generator-health.json")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    k6_test_run()
    slowshop_service()
    database()
    redis()
    host()
    loadgen()
