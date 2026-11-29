| request | SLO p95 ms | before p95 ms | after p95 ms | verdict |
|---|---|---|---|---|
| GET /api/products | 150 | 5.8 | 6.1 | meets SLO |
| GET /api/products/:id | 150 | 2.1 | 2.1 | meets SLO |
| GET /api/products/:id/recommendations | 150 | 2948.4 | 17.6 | fixed |
| POST /api/orders | 400 | 5.3 | 5.3 | meets SLO |
| GET /api/orders | 25 | 34.5 | 2.0 | fixed |
| GET /api/reports/top-products | 300 | 2.4 | 2.2 | meets SLO |

failed requests: before 0.00%, after 0.00% (limit 0.50%)
requests per second: before 68.4, after 71.7
dropped iterations before: 0
dropped iterations after: 0
