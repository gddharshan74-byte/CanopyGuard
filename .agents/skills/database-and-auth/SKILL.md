---
name: database-and-auth
description: >-
  Design relational database schemas, safe migrations, indexes, and
  authentication/authorization flows (sessions, OAuth, RBAC, row-level
  security) for full-stack web applications.
---

# Database & Authentication Skill

Use this skill when designing data models, writing queries/migrations, or implementing auth and permissions.

## 1. Schema & Migrations
* Always include `createdAt` and `updatedAt` timestamps on core tables.
* Add indexes on foreign keys, lookup columns (e.g., `email`, `slug`), and columns used in `WHERE` / `ORDER BY` clauses.
* Use transactions for multi-step mutations that must succeed or fail together.
* Never run destructive schema changes (`DROP COLUMN`, `DROP TABLE`) without explicit confirmation and a backup/migration plan.

## 2. Query Performance
* Select only the columns needed—avoid `SELECT *` on wide tables.
* Paginate list endpoints (cursor-based pagination preferred for large or real-time datasets).
* Prevent N+1 queries by using joins, `include`, or batched loaders.

## 3. Authentication & Authorization
* **Server-Side Enforcement**: Check authentication and authorization (ownership or role) on the server for every protected route, API endpoint, and server action—never rely solely on client-side route guards.
* **Least Privilege**: Enforce row-level ownership checks (`where: { id, userId: session.user.id }`) or Row-Level Security (RLS) policies.
* **Secrets & Tokens**: Store passwords with strong hashing (Argon2/bcrypt), use `HttpOnly`, `Secure`, `SameSite=Lax` cookies for sessions, and never expose service-role keys to the client.
