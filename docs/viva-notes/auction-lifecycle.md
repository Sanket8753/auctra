# Auctra Stage 4: Auction lifecycle

## The state machine

An auction is not simply "active" or "inactive". It moves through controlled
states: `DRAFT → PENDING_REVIEW → APPROVED → SCHEDULED → LIVE → ENDED → ARCHIVED`.
If an admin needs corrections, it moves from `PENDING_REVIEW` to
`CHANGES_REQUESTED`, and the seller can edit and submit it again.

The state machine is a server-side safety rule. For example, a seller cannot
make an auction live directly, and a buyer cannot update any auction. The API
checks the current status before every transition.

## Roles and ownership

- A `SELLER` creates, edits, and submits only auctions where `sellerId` matches
  the logged-in user.
- An `ADMIN` reviews, schedules, and moves auctions through system states.
- A `BUYER` has no lifecycle permissions at this stage.

## Audit log

Every creation, update, submission, review, schedule, and status change writes
an `AuditLog` record. This provides traceability: an admin can later answer who
made a change, when they made it, and to which auction.

## API endpoints

- `POST /auctions` — seller creates a draft.
- `GET /auctions/mine` — seller views their own auctions.
- `PATCH /auctions/:auctionId` — seller edits a draft or requested changes.
- `POST /auctions/:auctionId/submit` — seller sends it for review.
- `GET /auctions/admin/pending` — admin views submitted auctions.
- `POST /auctions/admin/:auctionId/review` — admin approves, requests changes, or cancels.
- `POST /auctions/admin/:auctionId/schedule` — admin adds start/end dates.

## What is deliberately not built

The current system does not automatically start/end auctions. A later scheduled
job will transition `SCHEDULED → LIVE → ENDED`. Bidding begins only after that
job and public auction discovery are introduced.
