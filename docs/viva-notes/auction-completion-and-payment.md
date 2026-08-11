# Auction completion and payment foundation

## What happens when an auction ends?

The API checks live auctions every 30 seconds. If `endsAt` has passed, it finds the highest bid. If the reserve price is met, that bidder becomes the winner and Auctra creates one order and one pending payment record in the same database transaction.

If there is no bid, or the reserve price is not met, the auction ends as unsold and no order is created.

## Why create an Order?

An auction is a bidding event; an order is the business agreement created after that event. Keeping them separate lets the delivery and payment workflow continue even though the auction has ended. `auctionId` is unique on `Order`, so a finished auction can create only one order.

## Why use a demo payment?

This stage uses provider `DEMO`. It updates a pending payment to `PAID` without calling a payment gateway or processing real money. This proves the order-payment workflow safely. A later stage can replace this action with a verified Stripe or Razorpay webhook.

## Interview explanation

“When an auction expires, a server-side finalisation service reads the highest valid bid, checks the reserve price, marks the auction as ended, and creates an order plus pending payment atomically. Atomicity prevents a duplicate order if the scheduler runs twice. The buyer can then complete a demo payment, which changes both the payment and order status. In production, a background worker and a verified payment-provider webhook would perform these jobs.”

## How to test locally

1. Bid on the live `Vintage Camera Collection` as a buyer, above its reserve price.
2. Run `npm run db:studio --workspace=@auctra/api`, open the displayed link, and set that auction's `endsAt` to a time in the past.
3. Restart `npm run dev`, or sign in as the admin and select **Finalise expired auctions**.
4. Sign in as the winning buyer. Under **My won auctions**, an order appears. Select **Complete demo payment**.

No real money is involved.
