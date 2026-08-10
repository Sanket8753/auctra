# Auctra Stage 2: Database foundation

## Why PostgreSQL?

An auction system has related and transactional data: users create auctions,
buyers place bids, and one winning bid can create one order. PostgreSQL is a
relational database, so it protects these relationships with foreign keys and
supports transactions for later bidding logic.

## Why Prisma?

Prisma is an ORM: it maps TypeScript code to database tables. Its schema is one
place to document tables, fields, relationships, constraints, and enums. It
also generates a type-safe database client.

## Key models

- `User` and `Role`: identity and permission category.
- `Auction`, `AuctionImage`, and `Bid`: the auction catalogue and bidding data.
- `Watchlist` and `Notification`: buyer engagement.
- `Order`, `Payment`, and `Delivery`: the workflow after an auction ends.
- `AuditLog`: a permanent record of important actions.

## Why use Decimal for money?

JavaScript uses binary floating-point numbers, which can represent money
imprecisely. Database Decimal columns keep values such as 99.99 exact.

## Why is Redis included now?

Redis is not used yet. It is started locally now because later stages will use
it for caching, rate limits, and scheduled/background jobs. PostgreSQL remains
the source of truth for auctions and payments.

## What the seed does

The seed creates BUYER, SELLER, and ADMIN roles, plus one demo buyer and seller.
Their password values are deliberately unusable placeholders. Authentication is
not implemented until Stage 3.

## Commands

```bash
cp apps/api/.env.example apps/api/.env
docker compose up -d
npm run db:generate --workspace=@auctra/api
npm run db:validate --workspace=@auctra/api
npm run db:migrate --workspace=@auctra/api -- --name init
npm run db:seed --workspace=@auctra/api
```

## Not built yet

No sign-up, login, database API, auction creation, or bidding has been built.
This stage defines the data safely before features use it.
