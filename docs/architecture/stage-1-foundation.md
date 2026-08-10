# Stage 1 architecture

```text
Browser (React + Vite, port 5173)
          |
          | HTTP request (later stages)
          v
API (Express, port 3001)
          |
          | Prisma ORM (Stage 2)
          v
PostgreSQL (port 5432)

Redis (port 6379) is available for future caching and background jobs.
```

The two applications are intentionally separate. The web app owns the user
interface; the API owns server-side rules and data. They will communicate over
HTTP, which lets either application be deployed independently later.
