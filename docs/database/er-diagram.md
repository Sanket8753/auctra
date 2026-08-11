# Auctra database diagram

```mermaid
erDiagram
  ROLE ||--o{ USER : assigns
  USER ||--o{ AUCTION : sells
  AUCTION ||--o{ AUCTION_IMAGE : contains
  USER ||--o{ BID : places
  AUCTION ||--o{ BID : receives
  USER ||--o{ WATCHLIST : saves
  AUCTION ||--o{ WATCHLIST : is_saved
  USER ||--o{ NOTIFICATION : receives
  AUCTION ||--o| ORDER : creates_after_winning
  USER ||--o{ ORDER : buys
  USER ||--o{ ORDER : sells
  ORDER ||--o| PAYMENT : has
  ORDER ||--o| DELIVERY : has
  USER ||--o{ AUDIT_LOG : performs
  AUCTION ||--o{ AUDIT_LOG : records
```

## Important constraints

- Every email is unique.
- A user can save a particular auction only once.
- An auction has at most one order, because one auction has one winner.
- An order has at most one payment and one delivery record.
- Prices use fixed two-decimal `Decimal` values rather than JavaScript floating-point numbers.
