# Cloudflare Worker API

This directory contains the Cloudflare Worker implementation for the Soft Cream ERP API. The Worker provides a high-performance, globally distributed RESTful API with direct D1 database access.

## Quick Start

### Prerequisites

- Node.js 18+ installed
- Cloudflare account
- Wrangler CLI installed globally: `npm install -g wrangler`
- Clerk account for authentication

### Local Development

1. **Install dependencies**:
   ```bash
   cd worker
   npm install
   ```

2. **Create `.dev.vars` file**:
   ```bash
   # worker/.dev.vars
   CLERK_SECRET_KEY=sk_test_xxxxxxxxxxxxx
   ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
   ```

3. **Run locally**:
   ```bash
   npm run dev
   ```

4. **Test the API**:
   ```bash
   curl http://localhost:8787/health
   ```

### Production Deployment

1. **Login to Cloudflare**:
   ```bash
   wrangler login
   ```

2. **Set production secrets**:
   ```bash
   wrangler secret put CLERK_SECRET_KEY
   wrangler secret put ALLOWED_ORIGINS
   ```

3. **Deploy**:
   ```bash
   npm run deploy
   ```

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for detailed deployment instructions.

## Project Structure

```
worker/
├── src/
│   ├── index.ts              # Main entry point
│   ├── router.ts             # Route definitions and handler
│   ├── middleware/
│   │   ├── auth.ts           # JWT authentication
│   │   ├── cors.ts           # CORS handling
│   │   ├── error.ts          # Error handling
│   │   └── index.ts          # Middleware exports
│   ├── routes/
│   │   ├── branches.ts       # Branch endpoints
│   │   ├── products.ts       # Product endpoints
│   │   ├── categories.ts     # Category endpoints
│   │   ├── inventory.ts      # Inventory endpoints
│   │   ├── sales.ts          # Sales endpoints
│   │   └── reports.ts        # Reports endpoints
│   ├── services/
│   │   ├── branches.ts       # Branch business logic
│   │   ├── products.ts       # Product business logic
│   │   ├── categories.ts     # Category business logic
│   │   ├── inventory.ts      # Inventory business logic
│   │   ├── sales.ts          # Sales business logic
│   │   └── reports.ts        # Reports business logic
│   ├── db/
│   │   ├── index.ts          # Database connection helper
│   │   └── schema.ts         # Drizzle schema (reused from main app)
│   ├── types/
│   │   ├── api.ts            # API request/response types
│   │   └── env.ts            # Environment types
│   └── utils/
│       ├── response.ts       # Response formatting helpers
│       └── validation.ts     # Input validation helpers
├── docs/
│   ├── API.md                # Complete API documentation
│   ├── ENV.md                # Environment variables guide
│   └── DEPLOYMENT.md         # Deployment guide
├── wrangler.toml             # Worker configuration
├── package.json              # Dependencies and scripts
├── tsconfig.json             # TypeScript configuration
└── README.md                 # This file
```

## Available Scripts

- `npm run dev` - Start local development server with hot reload
- `npm run deploy` - Deploy to Cloudflare Workers
- `npm test` - Run unit tests
- `npm run build` - Build TypeScript (for validation)
- `npm run lint` - Run linter

## API Endpoints

### Core Resources

- **Branches**: `/api/branches`
- **Products**: `/api/products`
- **Categories**: `/api/categories`
- **Inventory**: `/api/inventory`
- **Sales**: `/api/sales`
- **Reports**: `/api/reports`

### Health Check

- **Health**: `/health` (no auth required)

See [docs/API.md](./docs/API.md) for complete endpoint documentation.

## Authentication

All protected endpoints require a valid Clerk JWT token in the Authorization header:

```bash
curl -H "Authorization: Bearer <jwt_token>" \
     https://your-worker.workers.dev/api/branches
```

## Environment Variables

### Required

- `CLERK_SECRET_KEY` - Clerk authentication secret key
- `ALLOWED_ORIGINS` - Comma-separated list of allowed CORS origins

### Optional

- `LOG_LEVEL` - Logging level (debug, info, warn, error)
- `RATE_LIMIT_ENABLED` - Enable rate limiting (true/false)
- `CACHE_ENABLED` - Enable caching (true/false)

See [docs/ENV.md](./docs/ENV.md) for complete environment variables documentation.

## Database

The Worker uses Cloudflare D1 (SQLite) with Drizzle ORM for type-safe database access.

### Database Configuration

Configure in `wrangler.toml`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "soft-cream-erp"
database_id = "your-database-id"
```

### Run Migrations

```bash
# Local
wrangler d1 migrations apply soft-cream-erp --local

# Production
wrangler d1 migrations apply soft-cream-erp --remote
```

## Testing

### Run Tests

```bash
npm test
```

### Test Coverage

- Unit tests for services
- Integration tests for routes
- Response formatting tests
- Router tests

## Development Workflow

1. **Make changes** to source files
2. **Test locally** with `npm run dev`
3. **Run tests** with `npm test`
4. **Deploy** with `npm run deploy`
5. **Monitor** with `wrangler tail`

## CORS Configuration

Configure allowed origins in environment variables:

```bash
# Development
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# Production
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

## Error Handling

All errors return a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {}
  }
}
```

## Performance

- **Global Distribution**: Runs on Cloudflare's global network
- **Low Latency**: Sub-100ms response times
- **Auto-scaling**: Handles traffic spikes automatically
- **Caching**: Optional caching for expensive queries

## Security

- **JWT Authentication**: Clerk-based authentication
- **CORS Protection**: Configurable allowed origins
- **Rate Limiting**: Prevents API abuse
- **Input Validation**: All inputs validated before processing
- **SQL Injection Protection**: Drizzle ORM prevents SQL injection

## Monitoring

### View Logs

```bash
# Tail logs in real-time
wrangler tail

# Pretty format
wrangler tail --format pretty
```

### Analytics

View analytics in Cloudflare Dashboard:
- Request volume
- Error rates
- Latency percentiles
- Geographic distribution

## Troubleshooting

### Common Issues

**"Missing required environment variable"**
- Ensure `.dev.vars` exists for local development
- Verify secrets are set for production: `wrangler secret list`

**"Invalid Clerk token"**
- Check `CLERK_SECRET_KEY` is correct
- Verify using correct environment key (test vs live)

**"CORS error"**
- Verify `ALLOWED_ORIGINS` includes your frontend URL
- Remove trailing slashes from URLs

**"Database connection failed"**
- Check `wrangler.toml` database configuration
- Verify database exists: `wrangler d1 list`

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for more troubleshooting tips.

## Documentation

- **[API Documentation](./docs/API.md)** - Complete API reference
- **[Environment Variables](./docs/ENV.md)** - Environment configuration guide
- **[Deployment Guide](./docs/DEPLOYMENT.md)** - Deployment instructions

## Architecture

### Request Flow

```
Client Request
    ↓
CORS Middleware
    ↓
Authentication Middleware
    ↓
Router
    ↓
Route Handler
    ↓
Service Layer
    ↓
Database (D1)
    ↓
Response Formatter
    ↓
Error Handler (if needed)
    ↓
Client Response
```

### Design Principles

- **Separation of Concerns**: Routes, services, and database are separate
- **Type Safety**: Full TypeScript coverage
- **Error Handling**: Consistent error responses
- **Testability**: Services are easily testable
- **Performance**: Optimized for low latency

## Migration from Next.js

This Worker replaces Next.js Server Actions with RESTful API endpoints.

### Frontend Changes Required

Replace Server Actions:
```typescript
// Before (Server Action)
import { getBranches } from '@/lib/actions/branches'
const branches = await getBranches()

// After (API Call)
const response = await fetch('/api/branches', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
})
const { data: branches } = await response.json()
```

## Contributing

1. Create a feature branch
2. Make your changes
3. Add tests
4. Run tests: `npm test`
5. Test locally: `npm run dev`
6. Submit pull request

## Support

For issues or questions:
- Check [documentation](./docs/)
- Review [Cloudflare Workers docs](https://developers.cloudflare.com/workers/)
- Open an issue in the project repository

## Resources

- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [Wrangler CLI Documentation](https://developers.cloudflare.com/workers/wrangler/)
- [D1 Database Documentation](https://developers.cloudflare.com/d1/)
- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [Clerk Authentication Documentation](https://clerk.com/docs)
