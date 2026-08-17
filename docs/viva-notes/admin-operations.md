# Admin operations

## What the admin does

The admin is responsible for marketplace quality and safety. Admin tools are split into separate pages so each responsibility is easy to understand:

1. **Live monitoring** — inspect bids, bidders, prices, and the seller of a running auction.
2. **Review queue** — approve a seller listing or request changes before it is public.
3. **Schedule queue** — choose the start and end date/time for an approved auction.
4. **Close outcomes** — end a single auction, identify the winner, and create the next order/payment step.

## Important files

| File                                                  | Purpose                                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------- |
| `apps/web/src/features/admin/AdminDashboard.tsx`      | Admin pages and admin actions in the browser.                             |
| `apps/api/src/admin/admin.router.ts`                  | API routes for live monitoring, reports, restrictions, and risk profiles. |
| `apps/api/src/admin/risk.service.ts`                  | Creates the explainable risk score.                                       |
| `apps/api/src/auctions/auction.router.ts`             | Admin approval and scheduling actions.                                    |
| `apps/api/src/orders/auction-finalization.service.ts` | Turns an ended auction into a sold or unsold result.                      |

## Explainable risk score

The score is not artificial intelligence and it does not automatically ban anyone. It highlights details the admin should review:

- email is not verified;
- seller verification is incomplete;
- the account is very new;
- open reports already exist;
- the account is currently restricted.

An admin decides whether to report, apply a temporary restriction, suspend, or restore access. This is safer and easier to explain than letting an algorithm make a final punishment decision.

## Viva answer

> “The admin module separates quality control from bidding. Before an auction becomes public, the admin reviews and schedules it. While it is live, the admin can view the bid ladder and check risk indicators. When it ends, the same business service decides whether the reserve price was met and creates the order only for a valid winner. Every sensitive decision is kept auditable.”
