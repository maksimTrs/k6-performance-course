# Capacity and scaling: every command, query and dashboard link shown on screen

Generated from the lesson scene files (lane 10). `${...}` are filled in at recording time:
`${TRACE}` = a trace id picked from the search result, `${FROM}`/`${TO}` = the time range of the run.

## From breakpoint to capacity number

terminal:
```
docker ps --format '{{.Names}}: {{.Status}}' | grep '^capacity-' | sort
```

terminal:
```
ulimit -n 65535; k6 run -o opentelemetry --tag testid=s18-01 --summary-export results/capacity_one.json start/01_breakpoint_to_capacity.js
```

terminal:
```
python3 capacity_from_summary.py results/capacity_one.json
```

Grafana dashboard:
```
http://localhost:3000/d/k6-test-run/?var-testid=s18-01&from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana dashboard:
```
http://localhost:3000/d/load-generator-health/?var-testid=s18-01&from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana dashboard:
```
http://localhost:3000/d/host-containers/?from=${FROM:-now-5m}&to=${TO:-now}
```

## Headroom and peak planning

terminal:
```
python3 start/02_headroom_plan.py --capacity $(python3 capacity_from_summary.py results/capacity_one.json) --peak 5200 --growth 0.3 --headroom 0.4
```

## Scaling out: does double the instances give double the throughput

terminal:
```
bash start/03_scale_out.sh
```

Grafana dashboard:
```
http://localhost:3000/d/host-containers/?from=${FROM:-now-8m}&to=${TO:-now}
```

## Cost per request

terminal:
```
python3 start/05_cost_per_request.py --capacity $(python3 capacity_from_summary.py results/capacity_one.json)
```

## The capacity report
