# Section 13: A page budget for the SlowShop checkout

A hands-on task for this section: a page budget for the SlowShop checkout. Instructions, a question to answer and the solution are included.

About 45 minutes.

## Instructions

Target: the SlowShop HTML shop at `http://localhost:8081/` (start it with `docker compose up -d` in `apps/slowshop`).
Time: about 45 minutes. Solution: `solution.js`.

### The situation

The product owner says: "Checkout must feel instant. Every page of the buying journey has a budget."

| Page (tag `page:`) 
| URL 
| LCP p75 
| Extra budget 
|

|---|---|

| `login` 
| `/login.html` 
| < 1000 ms 
|  
|

| `products` 
| `/` 
| < 1500 ms 
| TTFB p95 < 300 ms 
|

| `product` 
| `/product.html?id=…` 
| < 1500 ms 
|  
|

| `cart` 
| `/cart.html` 
| < 1000 ms 
|  
|

| `checkout` 
| `/checkout.html` 
| < 1000 ms 
| click "Place order" until the confirmation is visible: p95 < 1500 ms 
|

For all pages together: CLS p75 < 0.1, INP p75 < 200 ms, no failed checks.

### What to build

One k6 browser script that:
1. Logs in as a seeded user. Use a different user per VU (`user<N>@example.test`, password `Passw0rd!`),
   because the cart belongs to the user and two VUs sharing one cart will break each other's checkout.
2. Opens the product list, opens the first product, adds it to the cart, opens the cart, goes to checkout,
   places the order and waits for the confirmation panel.
3. Tags every metric with the page it belongs to (`exec.vu.metrics.tags.page`) and sets one threshold per row
   of the table above.
4. Measures "click Place order until the confirmation is visible" in a custom `Trend` called `place_order_time`.
5. Takes a screenshot when a journey fails, and counts failed journeys in a `Counter` with a threshold of zero.
6. Runs 3 browser VUs for 30 seconds.

### Check yourself

- `K6_BROWSER_HEADLESS=true k6 run solution.js` exits with code 0 and prints one threshold line per page.
- Change one budget to 1 ms and run again: the exit code must be 99. If it is still 0, your tag does not match
  (a threshold on a tag with no samples passes silently).
- Bonus: switch on the `slow_supplier` fault (`curl -X PUT localhost:8081/admin/faults/slow_supplier -H 'Content-Type: application/json' -d '{"enabled":true}'`),
  run again, and explain which budget breaks and which does not. Switch the fault off afterwards.

## Question

Share your result: paste the key part of your script or command and the numbers or output you got, and write one or two sentences on what they mean.

## Solution

The full solution is in the course files, in `sections/12-browser/assignments/` (brief.md, solution.js).
