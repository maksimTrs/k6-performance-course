## k6: baseline vs candidate

| metric | baseline | candidate | change | verdict |
|---|---:|---:|---:|---|
| all requests p95 (ms) | 106.88 | 131.39 | +22.9% | WORSE |
| quotes p95 (ms) | 6.26 | 4.12 | -34.1% | same |
| pizza p95 (ms) | 120.98 | 112.37 | -7.1% | same |
| checkout p95 (ms) | 102.25 | 131.67 | +28.8% | WORSE |
| error rate (%) | 0.00 | 0.00 | +0.0% | same |
| throughput (req/s) | 14.74 | 13.94 | -5.4% | same |

VERDICT: REGRESSION in 2 metric(s): all requests p95 (ms), checkout p95 (ms)
