# Project Context: SOFT-CREAM-ERB-SYS

> **Last Updated:** 2026-01-25 05:24  
> **Phase:** Backend Complete → Frontend Integration

---

## 🎯 Current Focus
Frontend pages need to connect with backend APIs.

## 📊 Stack
- **Frontend:** Next.js 14 (App Router)
- **Backend:** Cloudflare Worker + Hono
- **Database:** D1 SQLite + Drizzle ORM
- **Auth:** Clerk → synced to `users` table

## ✅ Completed Work
1. Schema defined in `worker/src/db/schema.ts`
2. Services: `products.ts`, `categories.ts`, `inventory.ts`, `branches.ts`, `users.ts`
3. Routes: Full API layer in `worker/src/routes/`
4. Zod validators in `lib/validators/`
5. IDE Integration: `🟢 Connected to Antigravity`

## 🔧 Pending Tasks
| ID | Task | Priority | Status |
|----|------|----------|--------|
| F01 | ~~Verify frontend-backend API alignment~~ | HIGH | ✅ Done |
| F02 | ~~Add `POST /api/products/:id/stock` route~~ | HIGH | ✅ Done |
| F03 | ~~Standardize Product.status field~~ | MEDIUM | ✅ Done |
| F04 | ~~Align Inventory Movement Enums~~ | MEDIUM | ✅ Done |
| F05 | Create expenses/payroll frontend actions | LOW | 📋 Todo |

## 📁 Key Directories
```
worker/src/routes/    ← Backend API
lib/actions/          ← Frontend server actions
app/dashboard/        ← UI pages
```

---

## 🤖 CLI Commands (For Manual Use)

### Analyze Backend-Frontend Conflicts
```
Read worker/src/routes/ and lib/actions/. List endpoints with no frontend consumer and frontend calls with no backend.
```

### Generate API Documentation
```
Read all files in worker/src/routes/ and create docs/API_ENDPOINTS.md listing every endpoint with method, path, and parameters.
```
