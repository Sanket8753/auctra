# Auctra

Auctra is a learning-first, full-stack auction platform. It demonstrates the complete journey from account creation to auction review, live bidding, automatic bidding, payment, delivery, notifications, and admin moderation.

The project is intentionally organised by **feature**. When you want to understand something, open the matching frontend feature, backend folder, and viva note together.

## Start here

```bash
npm install
docker compose up -d
npm run db:generate --workspace=@auctra/api
npm run db:seed --workspace=@auctra/api
npm run dev
```

- Web app: `http://localhost:5173`
- API: `http://localhost:3001`
- Database viewer: `npm run db:studio --workspace=@auctra/api`

Demo accounts:

- Admin: `admin@auctra.local` / `Admin@123`
- Seller: `seller@auctra.local` / `Seller@123`
- Buyer: `buyer@auctra.local` / `Buyer@123`

## Read the project in this order

1. [Project foundation](docs/viva-notes/project-foundation.md)
2. [Database foundation](docs/viva-notes/database-foundation.md)
3. [Authentication](docs/viva-notes/authentication.md)
4. [Auction lifecycle](docs/viva-notes/auction-lifecycle.md)
5. [Real-time bidding](docs/viva-notes/realtime-bidding.md)
6. [Auction completion and payment](docs/viva-notes/auction-completion-and-payment.md)
7. [Delivery fulfilment](docs/viva-notes/delivery-fulfilment.md)
8. [Notifications](docs/viva-notes/notifications.md)
9. [Navigation and pages](docs/viva-notes/navigation-and-pages.md)
10. [Admin operations](docs/viva-notes/admin-operations.md)
11. [System learning guide](docs/architecture/system-learning-guide.md)

## Folder map

```text
apps/
  web/                 React user interface
    src/App.tsx        Application entry point and page selection
    src/features/      Feature-specific screens: auth, marketplace, seller, admin, orders, alerts
    src/components/    Small reusable UI helpers
    src/lib/           Shared browser helpers: routes, session, API URL
  api/                 Express backend
    src/auth/          Registration, login, JWT, roles
    src/auctions/      Seller auction lifecycle and public discovery
    src/bids/          Manual bids and automatic bids
    src/orders/        Auction finalisation, payment, delivery
    src/notifications/ In-app alerts and real-time notification events
    src/admin/         Monitoring, moderation, risk scoring
    src/app.ts         Router registration
    src/server.ts      HTTP server, Socket.IO, scheduled finalisation
docs/
  viva-notes/         Short interview-ready explanations
  architecture/       System maps and deeper technical explanations
```

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Main workflows

- Seller: draft → submit → admin review → schedule → live → ended
- Buyer: browse → manual bid or auto-bid → win → pay → confirm delivery
- Admin: inspect live activity → review listings → schedule approved listings → close one auction → moderate suspicious users

For the complete “what happens next?” explanation, read [the system learning guide](docs/architecture/system-learning-guide.md).
