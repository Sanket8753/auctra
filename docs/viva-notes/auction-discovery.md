# Auctra Stage 5: Auction discovery

Public users can browse only `SCHEDULED` and `LIVE` auctions. Drafts and auctions under review are excluded by the server query, not merely hidden in the screen.

`GET /api/auctions` supports keyword search, category and price filters, sorting, and safe pagination. The API limits each page to 24 results so a request cannot accidentally load the entire catalogue.

The marketplace screen calls this public API and renders auction cards. A buyer can save a public auction using the authenticated watchlist endpoints. A database unique constraint prevents the same buyer saving the same auction twice.
