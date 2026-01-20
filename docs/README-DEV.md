# Development Setup - Full Stack (Next.js + Cloudflare Worker API)

## Overview
This project now uses a **Cloudflare Worker API** as the backend instead of Next.js Server Actions. The frontend (Next.js) communicates with the Worker API via HTTP calls.

## Architecture
```
Frontend (Next.js) → Worker API (Cloudflare) → D1 Database
```

## Quick Start

### 1. Environment Setup
Copy `.env.local.example` to `.env.local` and configure:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
NEXT_PUBLIC_WORKER_API_URL=http://localhost:8787
```

### 2. Database Setup (D1 Remote)
```bash
# Apply migrations to remote D1
pnpm db:migrate:remote

# Apply views
pnpm db:views:remote

# Seed demo data
pnpm db:seed:remote
```

### 3. Start Development Stack

#### Option A: Automated Script (Recommended)
```powershell
.\scripts\start-full-stack.ps1
```

#### Option B: Manual
```powershell
# Terminal 1: Start Worker API
.\scripts\start-worker-dev.ps1

# Terminal 2: Start Frontend
pnpm dev
```

### 4. Access Points
- Frontend: http://localhost:3000
- Worker API: http://localhost:8787
- Worker Health: http://localhost:8787/health

## API Client Usage
The frontend uses the new `api` client from `@/lib/api-client.ts`:

```typescript
import { api } from '@/lib/api-client'

// GET
const branches = await api.get('/api/branches')

// POST
const newBranch = await api.post('/api/branches', { name: 'New Branch' })

// PUT
const updated = await api.put('/api/branches/123', { name: 'Updated' })

// DELETE
await api.delete('/api/branches/123')
```

## Migration from Server Actions
Pages are being migrated from Server Actions to Worker API calls:

### Before (Server Actions)
```typescript
import { getBranches } from '@/lib/actions/branches'
const branches = await getBranches()
```

### After (Worker API)
```typescript
import { api } from '@/lib/api-client'
const response = await api.get('/api/branches')
const branches = response.branches || []
```

## Worker API Endpoints
- `GET /health` - Health check
- `GET /api/branches` - List branches
- `GET /api/products` - List products
- `GET /api/categories` - List categories
- `POST /api/branches` - Create branch
- `PUT /api/branches/:id` - Update branch
- `DELETE /api/branches/:id` - Delete branch

## Authentication
The Worker API uses Clerk JWT tokens. The `api` client automatically includes the Authorization header when a user is authenticated.

## Troubleshooting

### Worker API fails to start
If you get "write EOF" errors:
1. Update wrangler: `npm install -g wrangler@latest`
2. Use the provided scripts instead of direct commands
3. Make sure no other process is using port 8787

### Frontend can't reach Worker API
1. Ensure Worker API is running on http://localhost:8787
2. Check `NEXT_PUBLIC_WORKER_API_URL` in `.env.local`
3. Verify CORS settings in `worker/wrangler.toml`

### Database connection issues
1. Ensure D1 database is configured in `worker/wrangler.toml`
2. Check that migrations have been applied to remote D1
3. Verify database ID matches your Cloudflare D1 instance

## Development Workflow
1. Make changes to Worker API routes in `worker/src/routes/`
2. Update frontend pages to use `api` client instead of Server Actions
3. Test both services running locally
4. Deploy Worker API: `cd worker && wrangler deploy`
5. Update `NEXT_PUBLIC_WORKER_API_URL` for production

## Next Steps
- [ ] Complete migration of all pages from Server Actions to Worker API
- [ ] Implement authentication middleware in Worker
- [ ] Add comprehensive error handling
- [ ] Set up production deployment pipeline
