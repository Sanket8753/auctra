# Delivery and fulfilment

## Workflow

1. A buyer completes the demo payment and the order becomes `PAID`.
2. Only the seller who owns that order can add a carrier and tracking number.
3. Shipping creates or updates the `Delivery` record and changes the order to `SHIPPED`.
4. Only the winning buyer can confirm receipt. The delivery becomes `CONFIRMED` and the order becomes `DELIVERED`.

## Why role checks matter

The API uses the user ID from the signed-in JWT, not an ID supplied by the browser. A seller cannot ship someone else's order, and a different buyer cannot confirm delivery. Each important change is also written to `AuditLog`.

## Interview explanation

“After payment, Auctra separates order status from delivery details. The seller records the carrier and tracking reference, while the buyer confirms final receipt. Every API endpoint enforces ownership through the authenticated user ID, preventing one user from changing another user’s order.”
