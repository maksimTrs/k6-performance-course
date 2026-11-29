# SlowShop sale readiness: READY

| SLO | request | limit ms | measured ms | ok |
|---|---|---|---|---|
| S1 | GET /api/products | 150 | 6.1 | yes |
| S1 | GET /api/products/:id | 150 | 2.1 | yes |
| S1 | GET /api/products/:id/recommendations | 150 | 17.6 | yes |
| S2 | POST /api/orders | 400 | 5.3 | yes |
| S2 | GET /api/orders | 25 | 2.0 | yes |
| S3 | GET /api/reports/top-products | 300 | 2.2 | yes |

Failed requests: 0% (limit 0.5%). Requests sent: 4381.

## What we tested
We sent the traffic we expect in the busiest hour of the sale, including this year's growth: people browsing, people buying, and staff opening the sales report. In total the shop answered 4381 requests, about 71.7 every second.

## What we found
Overall result: READY. Out of every hundred requests, 0 failed; the limit we agreed is 0.5. For browsing, 19 out of 20 product lists arrived within 6.1 milliseconds (limit 150) and 19 out of 20 recommendation lists within 17.6 milliseconds (limit 150). For buying, 19 out of 20 orders were placed within 5.3 milliseconds (limit 400) and the page that lists a customer's orders came back within 2.0 milliseconds (limit 25).

## What it means
The table above shows each promise next to what we measured. Where a line says NO, customers would notice the wait at the busiest hour, and that item must be fixed and measured again before the sale. Where every line says yes, the shop keeps its promises at the planned traffic.

## Not tested
- A sale that lasts all day: this run was minutes, not hours, so slow memory growth would not show.
- Traffic above the plan, apart from the short push-notification spike profile.
- Payment and delivery partners: the test environment uses a stand-in for the supplier service.
- Real customer devices and networks: we measured the server, not the phone in the customer's hand.

---
Text source: recorded reply (hand-written for the course, no model was called). Numbers: the k6 summary file. Draft problems found: none
