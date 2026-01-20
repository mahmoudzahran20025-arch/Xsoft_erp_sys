# D1-Only Development Setup

## Overview
This project now uses **Cloudflare D1** exclusively for both development and production. No more `better-sqlite3` dependency issues!

## Architecture
```
Frontend (Next.js) → D1 Database (Cloudflare)
```

## Quick Start

### 1. Environment Setup
Make sure you have:
- Cloudflare account
- Wrangler CLI installed
- D1 database created

### 2. Create D1 Database (if not exists)
```bash
wrangler d1 create soft_cream_erbz
```

### 3. Setup Database
```bash
# Apply migrations
pnpm db:migrate:local

# Apply seed data
pnpm db:seed:local
```

### 4. Start Development
```bash
# Option A: Use D1 development (recommended)
pnpm dev:d1

# Option B: Regular dev (may have DB issues)
pnpm dev
```

## Database Access

### API Routes (D1)
All API routes now use D1 directly:
```typescript
import { getDbFromRequest } from '@/lib/db-d1'

export async function GET(req: Request) {
  const db = getDbFromRequest(req)
  // Use db with Drizzle ORM
}
```

### Worker API (Alternative)
You can also use the Worker API:
```bash
cd worker && wrangler dev --local --port 8787
```

## Key Changes

### Removed Dependencies
- ❌ `better-sqlite3` - No more native binding issues
- ❌ Local SQLite files

### Added
- ✅ `lib/db-d1.ts` - D1-only database access
- ✅ `scripts/start-d1-dev.ps1` - D1 development script
- ✅ Updated API routes to use D1 binding

### Benefits
- ✅ No native compilation issues
- ✅ Same database in dev and production
- ✅ Better performance
- ✅ Edge-ready

## Troubleshooting

### "D1 binding not found"
Make sure you're running with wrangler:
```bash
pnpm dev:d1
# or
wrangler pages dev .next --d1 DB:soft_cream_erbz
```

### Migration Issues
```bash
# Reset and reapply
wrangler d1 execute soft_cream_erbz --local --command="DROP TABLE IF EXISTS branches"
pnpm db:migrate:local
pnpm db:seed:local
```

### Port Conflicts
The D1 dev script uses Next.js on port 3000. If port is busy:
```bash
# Kill process on port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

## Production Deployment
```bash
# Deploy to Cloudflare Pages
pnpm build

# Apply remote migrations
pnpm db:migrate:remote

# Deploy with D1 binding
wrangler pages deploy .next --project-name inventory-erp-system
```

## Environment Variables
Create `.env.local`:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
```

No database URLs needed - D1 binding is automatic!
