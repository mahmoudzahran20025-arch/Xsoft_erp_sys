# Cloudflare Worker API Specification

## Overview

This specification defines a **Cloudflare Worker API** that will serve as the backend for the Soft Cream ERP system. The Worker provides a clean, RESTful API with direct D1 database access, replacing the Next.js Server Actions approach.

## Why Worker API?

### Benefits

1. **Direct D1 Access** - No HTTP API limitations, native D1 binding
2. **Better Development Experience** - `wrangler dev` works perfectly with local D1
3. **Separation of Concerns** - Clean API/Frontend separation
4. **Performance** - Edge computing, faster responses
5. **Scalability** - Serverless, auto-scaling
6. **Cost-Effective** - Pay per request

### Architecture

```
┌─────────────────┐
│   Frontend      │
│  (React/Next)   │
└────────┬────────┘
         │ HTTPS
         ↓
┌─────────────────┐
│  Worker API     │
│ (Cloudflare)    │
└────────┬────────┘
         │ D1 Binding
         ↓
┌─────────────────┐
│   Database      │
│ (Cloudflare D1) │
└─────────────────┘
```

## Files

- **requirements.md** - Detailed requirements with user stories
- **design.md** - Technical design and architecture
- **tasks.md** - Implementation plan with tasks

## Key Features

### Core Infrastructure
- Router-based request handling
- Middleware for auth, CORS, errors
- Type-safe database access with Drizzle ORM
- Consistent JSON responses

### Endpoints
- Branches CRUD
- Products CRUD with filtering
- Categories CRUD with hierarchy
- Inventory management
- Sales processing
- Reports generation

### Security
- Clerk JWT authentication
- Input validation
- CORS configuration
- Rate limiting ready

### Development
- Local development with `wrangler dev`
- Local D1 database
- Hot reload
- TypeScript support

## Implementation Approach

### Phase 1: Core (Tasks 1-3)
- Setup project structure
- Implement router
- Add middleware

### Phase 2: Basic Endpoints (Tasks 4-6)
- Branches
- Products
- Categories

### Phase 3: Advanced Endpoints (Tasks 7-9)
- Inventory
- Sales
- Reports

### Phase 4: Polish (Tasks 10-13)
- Health checks
- Testing
- Documentation
- Deployment

## Estimated Timeline

- **Phase 1:** 2-3 hours
- **Phase 2:** 2-3 hours
- **Phase 3:** 2-3 hours
- **Phase 4:** 1-2 hours

**Total:** 7-11 hours

## Code Reuse

### From Existing Project
- Database schema (`db/schema.ts`)
- Validation schemas (`lib/validation/schemas.ts`)
- Business logic patterns from `lib/actions/*`

### New Code
- Worker entry point
- Router implementation
- Middleware layer
- Service layer
- API response formatting

## Frontend Changes

### Minimal Changes Required

**Before (Server Actions):**
```typescript
import { getBranches } from '@/lib/actions/branches'

const branches = await getBranches()
```

**After (API Calls):**
```typescript
const response = await fetch('https://api.example.com/api/branches')
const { data: branches } = await response.json()
```

### Benefits
- Same data structure
- Better error handling
- Loading states
- Caching support

## Next Steps

1. Review requirements.md
2. Review design.md
3. Review tasks.md
4. Start implementation with Task 1

## Questions?

- **Q: Will this break the existing Next.js app?**
  - A: No, we'll create the Worker in a separate directory

- **Q: Can I test locally?**
  - A: Yes, `wrangler dev` provides full local development

- **Q: How long to migrate frontend?**
  - A: 1-2 hours to replace Server Actions with API calls

- **Q: What about authentication?**
  - A: Clerk JWT tokens work the same way

- **Q: Performance impact?**
  - A: Actually faster due to edge computing and direct D1 access

## Ready to Start?

Review the spec files and let me know if you want to:
1. Proceed with implementation
2. Modify any requirements
3. Clarify any design decisions
