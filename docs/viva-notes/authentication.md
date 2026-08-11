# Auctra Stage 3: Authentication

## Login flow

1. The React form sends email and password over HTTPS to the API.
2. The API validates the input, finds the user, and compares the password with its bcrypt hash.
3. On success, the API returns a short-lived access JWT and puts a longer-lived refresh JWT in an HTTP-only cookie.
4. Protected requests send `Authorization: Bearer <access token>`.
5. Middleware verifies the access token and attaches the authenticated user identity to the request.

## Why two tokens?

The access token expires quickly (15 minutes), reducing risk if it is stolen. The refresh token lasts seven days but cannot be read by browser JavaScript because it is HTTP-only. A refresh request rotates it, replacing the old session token.

## Role control

Only BUYER and SELLER are selectable during registration. ADMIN is seeded directly in the database, so a visitor cannot make themselves an administrator. Later routes use `requireRole` to limit sensitive actions.

## Test plan

Test successful registration and login, duplicate email rejection, invalid password rejection, missing/invalid access tokens, and an API route requiring a different role.
