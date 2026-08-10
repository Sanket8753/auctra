# Auctra Stage 1: Project foundation

## What was built

- A React user interface in `apps/web`.
- An Express API in `apps/api`.
- A shared TypeScript package for code used by both applications.
- A health-check API endpoint: `GET /health`.
- An automated test proving that endpoint returns the expected response.

## Why use a monorepo?

A monorepo keeps related applications in one Git repository. This makes it
easy to share types, keep versions together, and understand the whole system
without managing separate repositories.

## What does the health check do?

`GET /health` is a tiny endpoint that confirms the API has started. Deployment
platforms and monitoring tools can use it to know whether the service is
available.

## Request flow

1. A browser or test sends `GET /health` to the Express API.
2. Express matches the route in `apps/api/src/app.ts`.
3. The route returns JSON with HTTP status 200.
4. The test checks both the status and returned JSON.

## Not built yet

There is no database, authentication, auction data, bidding, payments, or
real-time communication. The next stage will design the database foundation.
