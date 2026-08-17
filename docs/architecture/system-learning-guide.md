# Auctra system learning guide

This guide is the quickest way to understand Auctra end-to-end for a demo, interview, or viva.

## The one-sentence explanation

> Auctra is a role-based auction platform where sellers submit listings, admins control publication, buyers bid in real time, and a completed auction becomes an order, payment, and delivery workflow.

## 1. Start from the frontend entry point

Open `apps/web/src/App.tsx` first.

`App.tsx` deliberately has only four jobs:

1. Read the current hash route, such as `#/admin`.
2. Keep the signed-in user and access token in React state.
3. Send login/register forms to the API.
4. Select the correct feature screen for the route and user role.

Supporting frontend files:

| File/folder | Why it exists |
| --- | --- |
| `src/lib/routes.ts` | One place for every page address and role default route. |
| `src/lib/auth.ts` | Defines the session shape and API URL. |
| `src/components/PageAccess.tsx` | Reusable “sign in required” and role permission messages. |
| `src/features/auth/AuthPage.tsx` | The visual login/register page, separated from routing logic. |
| `src/AppShell.tsx` | Header, role-aware navigation, and logout menu. |

## 2. Understand one API request

Every backend request follows the same path:

```text
React component
  → fetch('/api/...')
  → Express router for that feature
  → authentication / role middleware (when required)
  → Prisma database query or transaction
  → JSON response
  → React updates the screen
```

Example: placing a bid.

```text
Marketplace → BidPanel
  → POST /api/auctions/:auctionId/bids
  → bid.router.ts checks BUYER role and bid amount
  → Prisma transaction stores bid and updates auction price
  → Socket.IO broadcasts new price
  → all open marketplace screens update immediately
```

## 3. Backend feature map

| Folder | Main responsibility | Read first |
| --- | --- | --- |
| `auth/` | Password hashing, JWT access token, refresh session, roles | `auth.router.ts` |
| `auctions/` | Seller drafts, admin approval, scheduling, public search | `auction.router.ts` |
| `bids/` | Manual bidding and maximum auto-bidding | `bid.router.ts` |
| `orders/` | Ends auctions, creates order/payment, ships items | `auction-finalization.service.ts` |
| `notifications/` | Saves alerts and emits real-time notification events | `notification.service.ts` |
| `admin/` | Live monitoring, user reports, timeouts, risk score | `admin.router.ts` |

`apps/api/src/app.ts` mounts every router. `apps/api/src/server.ts` creates Socket.IO and runs the repeated expired-auction finalisation check.

## 4. Database model in simple language

| Model | Meaning |
| --- | --- |
| `User` and `Role` | Who is using the app and whether they are buyer, seller, or admin. |
| `Auction` | The listing, price rules, dates, status, seller, and winning bid. |
| `Bid` | A public bid made by a buyer. |
| `AutoBid` | A buyer’s private maximum amount. It is never displayed to other users. |
| `Order` | Created only if the final auction has a valid winning bid. |
| `Payment` | Demo payment state for an order. |
| `Delivery` | Carrier/tracking and delivery confirmation state. |
| `Notification` | A durable alert shown in All alerts. |
| `UserReport` | A moderation record created by an admin. |
| `AuditLog` | A history of important actions for traceability. |

The complete Prisma schema is in `apps/api/prisma/schema.prisma`.

## 5. The auction lifecycle

```text
DRAFT
  → PENDING_REVIEW
  → APPROVED or CHANGES_REQUESTED
  → SCHEDULED
  → LIVE
  → ENDED
```

The allowed transitions are centralised in `apps/api/src/auctions/auction.workflow.ts`. That separation is important: the API cannot accidentally move an auction to an invalid status.

## 6. How auto-bidding works

1. Each buyer privately saves a maximum.
2. A manual bid or another maximum triggers the comparison.
3. The greatest maximum is the current winner.
4. The displayed price becomes only one increment above the next competitor, never the winner’s private maximum.

This logic lives in `apps/api/src/bids/bid.router.ts` and `apps/api/src/bids/auto-bid.router.ts`.

## 7. How an auction becomes a sale

`auction-finalization.service.ts` is kept separate from HTTP routes because two things can call it:

- the server’s scheduled check when an auction reaches its end date;
- an admin’s controlled close action.

It finds the highest bid, checks the reserve price, marks the auction `ENDED`, and—when sold—creates the order and pending demo payment in one database transaction.

## 8. Admin risk scoring: what it does and does not do

`admin/risk.service.ts` produces an explainable score from currently available data:

- unverified email;
- incomplete seller verification;
- very new account;
- open reports;
- active account restriction.

The score is a review aid. It does **not** automatically ban people. An admin must choose Report, Restrict, or Restore.

## 9. Best viva explanation for technology choices

- **React + TypeScript:** typed, component-based user interface.
- **Express + TypeScript:** simple, structured REST API with typed business logic.
- **PostgreSQL + Prisma:** reliable relational data with migrations and safer database queries.
- **JWT + refresh cookie:** short-lived access authentication plus a safer renewable session.
- **Socket.IO:** pushes bid and alert changes to connected users without refresh.
- **Docker Compose:** starts the same local PostgreSQL and Redis services for every developer.

## 10. When learning a feature

Use this repeatable sequence:

1. Read the matching viva note in `docs/viva-notes`.
2. Open the React component that starts the action.
3. Find the API route being called with `fetch(`.
4. Follow the Prisma query or transaction.
5. Check which database models change.
6. Test the feature using a demo account and Prisma Studio.

That gives you the full end-to-end story instead of memorising separate files.
