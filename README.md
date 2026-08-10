# Auctra

Auctra is a learning-first, full-stack online auction platform. The project is
built in small, testable stages so its architecture and decisions are easy to
explain in an interview or viva.

## Stage 1: Project foundation

This stage contains a React frontend, an Express API, shared TypeScript types,
and one health-check test. It intentionally does **not** include a database,
authentication, auctions, or payments.

### Requirements

- Node.js 20 or later
- npm 10 or later

### Run locally

```bash
npm install
npm run dev
```

- Web app: `http://localhost:5173`
- API health check: `http://localhost:3001/health`

### Checks

```bash
npm run lint
npm run typecheck
npm test
```

### Local database (Stage 2)

Copy the API environment template, start PostgreSQL and Redis, then create the
database tables and demo data:

```bash
cp apps/api/.env.example apps/api/.env
docker compose up -d
npm run db:generate --workspace=@auctra/api
npm run db:validate --workspace=@auctra/api
npm run db:migrate --workspace=@auctra/api -- --name init
npm run db:seed --workspace=@auctra/api
```

## Repository layout

```text
apps/web       React + Vite user interface
apps/api       Express HTTP API
packages/shared Shared TypeScript types and constants
packages/config Shared developer-tool configuration
docs           Architecture and viva-learning notes
```
