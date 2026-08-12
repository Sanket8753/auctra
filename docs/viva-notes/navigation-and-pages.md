# Navigation and separate pages

## Why split pages?

Early stages used one dashboard to focus on the business workflow. As features grew, separate URLs made the application easier to use and maintain. Each page now represents a user task rather than placing every task on one screen.

## Current routes

- `/#/` — public auction marketplace
- `/#/login` and `/#/register` — authentication
- `/#/buyer/orders` — buyer payment and delivery actions
- `/#/seller` — seller auction creation and fulfilment
- `/#/admin` — review, scheduling and auction finalisation
- `/#/notifications` — full notification history

## Why hash routes?

Hash routing works with the existing Vite development server without server rewrite configuration. The browser URL changes after `#`, and React chooses the page to render. The backend still enforces roles; hiding a page in the UI is not treated as security.

## Interview explanation

“I first built the end-to-end business rules, then separated the interface into task-based pages. URL navigation improves usability and lets each role concentrate on its own tasks. The frontend shows role-appropriate routes, while Express independently validates the JWT and role on every protected API endpoint.”
