# Deprecated Routes Archive

This folder contains deprecated route files that have been replaced with SQL-first versions.

## Archived Files

| File | Replacement | Archived Date |
|------|-------------|---------------|
| `users.ts.deprecated` | `routes/users-v2.ts` | 2026-01-22 |
| `notifications.ts.deprecated` | `routes/notifications-v2.ts` | 2026-01-22 |

## Why Archived?

These files used **Drizzle ORM** directly in route handlers. They were replaced with SQL-first architecture using:
- Repository pattern (`/repositories/*.repository.ts`)
- Raw SQL queries (`/db/sql/*-queries.ts`)

## DO NOT DELETE

Keep these files for reference in case of rollback needs.
