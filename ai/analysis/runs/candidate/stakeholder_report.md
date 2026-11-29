# DRAFT: Product recommendations became very slow in this test; the rest of the shop was unaffected

_Test s24-candidate-192234 compared with s24-baseline-192208. Drafted by a recorded reply (offline mode, hand-written for the course)._

## What we tested

We ran the same browse-and-buy test twice against the shop with 10 simulated shoppers, once as a reference and once on the version under review. The second run had a test switch turned on that makes the outside supplier service answer slowly.

## What we found

The recommendations box on the product page went from a typical wait of 13.68 ms to 2451.35 ms. Browsing, the product page itself and login stayed as fast as before, and no request failed.

## Risk to users

A shopper who opens a product page would wait two to three seconds for recommendations whenever the supplier is slow. Nothing breaks, but the page feels stuck, and the shop serves fewer shoppers in the same time.

## Recommendation

Do not treat this as a release blocker by itself, because the slowness was switched on deliberately for the test. Ask the team to decide how the product page should behave when the supplier is slow, for example showing the page without recommendations after a short wait.

## Open questions

- How often is the real supplier this slow? The test cannot tell; the supplier's own monitoring can.
- Login, basket and checkout were called too few times in this short test to compare.
- The test used 10 shoppers. Behaviour at real traffic levels was not measured.

---
Reviewed and signed off by: ____________________  Date: __________
