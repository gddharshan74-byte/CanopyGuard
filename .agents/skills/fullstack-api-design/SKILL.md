---
name: fullstack-api-design
description: >-
  Design and implement type-safe, secure, and maintainable backend APIs,
  server actions, validation schemas, error handling, and rate limiting
  for full-stack web applications.
---

# Full-Stack API Design Skill

Use this skill when building backend routes, server actions, webhooks, or external API integrations.

## 1. Input Validation & Type Safety
* Validate **every** request body, query param, and path param at the boundary using a schema validator (e.g., **Zod**).
* Never trust client-supplied user IDs, roles, or prices—derive them from the authenticated session or database.

## 2. Consistent Error Handling
* Return structured error responses with appropriate HTTP status codes (`400` validation, `401` unauthenticated, `403` forbidden, `404` not found, `409` conflict, `429` rate-limited, `500` unexpected).
* Never leak stack traces, SQL errors, or internal environment details in production responses.

## 3. Security & Reliability
* **Rate Limiting**: Apply rate limiting on auth, contact/lead forms, AI endpoints, and public mutations.
* **Idempotency**: Make webhook handlers and payment/order mutations idempotent.
* **CORS & Headers**: Restrict CORS origins explicitly in production; set security headers (`X-Content-Type-Options`, `Referrer-Policy`, CSP where applicable).
* **Environment Variables**: Validate required env vars at startup so missing secrets fail fast.
