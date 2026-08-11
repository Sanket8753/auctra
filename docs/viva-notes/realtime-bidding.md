# Auctra Stage 6: Real-time manual bidding

## Safe bid flow

1. A buyer sends a proposed amount to the API.
2. The API checks that the auction is live, has not expired, and is not owned by that buyer.
3. It checks the amount is at least the current price plus the minimum increment.
4. A PostgreSQL serializable transaction creates the bid and updates the current price together.
5. The API emits a Socket.IO event to everyone viewing that auction.

## Why use a transaction?

Two buyers may press Bid at nearly the same time. The transaction makes the database treat the bid creation and price update as one all-or-nothing operation. This prevents the displayed price from being updated without a matching bid record.

## Why Socket.IO?

Normal HTTP gives one response to one requester. Socket.IO keeps a live connection, so the server can push the new price to all browsers joined to the auction room without requiring a page refresh.

## Current limitation

This stage supports manual bids only. Automatic bidding and closing auctions are separate later stages.
