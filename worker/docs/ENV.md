# Environment Variables Documentation

## Overview

This document describes all environment variables used by the Cloudflare Worker API. Environment variables are configured differently for local development and production deployment.

## Configuration Methods

### Local Development

For local development with `wrangler dev`, create a `.dev.vars` file in the worker directory:

```bash
# worker/.dev.vars
CLERK_SECRET_KEY=sk_test_xxxxxxxxxxxxx
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
```

**Note**: The `.dev.vars` file should NOT be committed to version control. Add it to `.gitignore`.

### Production Deployment

For production, set environment variables using Wrangler CLI or Cloudflare Dashboard:

#### Using Wrangler CLI

```bash
# Set a single variable
wrangler secret put CLERK_SECRET_KEY

# You'll be prompted to enter the value
```

#### Using Cloudflare Dashboard

1. Go to Workers & Pages
2. Select your worker
3. Go to Settings → Variables
4. Add environment variables under "Environment Variables" or "Secrets"

## Required Variables

### CLERK_SECRET_KEY

**Type**: Secret  
**Required**: Yes  
**Description**: Secret key for validating Clerk JWT tokens

**How to get**:
1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Select your application
3. Go to API Keys
4. Copy the "Secret Key" (starts with `sk_`)

**Example**:
```
CLERK_SECRET_KEY=sk_test_abcdefghijklmnopqrstuvwxyz1234567890
```

**Security**: This is a sensitive value. Never commit it to version control or expose it publicly.

### ALLOWED_ORIGINS

**Type**: Environment Variable  
**Required**: Yes  
**Description**: Comma-separated list of allowed origins for CORS

**Format**: Comma-separated URLs without trailing slashes

**Example**:
```
# Development
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# Production
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

**Notes**:
- Do not include trailing slashes
- Include all domains that will access the API
- For development, include all local ports you use
- For production, include your production domain(s)

## Optional Variables

### DATABASE_ID

**Type**: Binding (configured in wrangler.toml)  
**Required**: Yes (but configured differently)  
**Description**: D1 database binding name

**Configuration**: Set in `wrangler.toml`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "soft-cream-erp"
database_id = "your-database-id"
```

**How to get database_id**:
```bash
wrangler d1 list
```

### LOG_LEVEL

**Type**: Environment Variable  
**Required**: No  
**Default**: `info`  
**Description**: Logging level for the worker

**Possible values**:
- `debug` - Detailed debugging information
- `info` - General informational messages
- `warn` - Warning messages
- `error` - Error messages only

**Example**:
```
LOG_LEVEL=debug
```

### RATE_LIMIT_ENABLED

**Type**: Environment Variable  
**Required**: No  
**Default**: `true`  
**Description**: Enable or disable rate limiting

**Possible values**: `true` or `false`

**Example**:
```
RATE_LIMIT_ENABLED=true
```

### RATE_LIMIT_MAX_REQUESTS

**Type**: Environment Variable  
**Required**: No  
**Default**: `1000`  
**Description**: Maximum requests per minute for authenticated users

**Example**:
```
RATE_LIMIT_MAX_REQUESTS=1000
```

### CACHE_ENABLED

**Type**: Environment Variable  
**Required**: No  
**Default**: `true`  
**Description**: Enable or disable caching for expensive queries

**Possible values**: `true` or `false`

**Example**:
```
CACHE_ENABLED=true
```

### CACHE_TTL

**Type**: Environment Variable  
**Required**: No  
**Default**: `300` (5 minutes)  
**Description**: Cache time-to-live in seconds

**Example**:
```
CACHE_TTL=600
```

## Environment-Specific Configuration

### Development Environment

Create `worker/.dev.vars`:

```bash
# Authentication
CLERK_SECRET_KEY=sk_test_xxxxxxxxxxxxx

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# Logging
LOG_LEVEL=debug

# Features
RATE_LIMIT_ENABLED=false
CACHE_ENABLED=false
```

### Staging Environment

Set via Wrangler or Dashboard:

```bash
# Authentication
CLERK_SECRET_KEY=sk_test_xxxxxxxxxxxxx

# CORS
ALLOWED_ORIGINS=https://staging.yourdomain.com

# Logging
LOG_LEVEL=info

# Features
RATE_LIMIT_ENABLED=true
CACHE_ENABLED=true
CACHE_TTL=300
```

### Production Environment

Set via Wrangler or Dashboard:

```bash
# Authentication
CLERK_SECRET_KEY=sk_live_xxxxxxxxxxxxx

# CORS
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

# Logging
LOG_LEVEL=warn

# Features
RATE_LIMIT_ENABLED=true
CACHE_ENABLED=true
CACHE_TTL=600
RATE_LIMIT_MAX_REQUESTS=1000
```

## Setting Variables via Wrangler

### Set a Secret

```bash
# Interactive prompt
wrangler secret put CLERK_SECRET_KEY

# From file
echo "sk_test_xxxxx" | wrangler secret put CLERK_SECRET_KEY
```

### Set an Environment Variable

Add to `wrangler.toml`:

```toml
[env.production.vars]
ALLOWED_ORIGINS = "https://yourdomain.com"
LOG_LEVEL = "warn"
RATE_LIMIT_ENABLED = "true"
```

Or use the dashboard for sensitive values.

### List Secrets

```bash
wrangler secret list
```

### Delete a Secret

```bash
wrangler secret delete CLERK_SECRET_KEY
```

## Validation

The worker validates required environment variables on startup. If any required variables are missing, the worker will fail to start with a clear error message.

## Security Best Practices

1. **Never commit secrets**: Add `.dev.vars` to `.gitignore`
2. **Use different keys per environment**: Use test keys for development, live keys for production
3. **Rotate secrets regularly**: Update `CLERK_SECRET_KEY` periodically
4. **Limit CORS origins**: Only include necessary domains in `ALLOWED_ORIGINS`
5. **Use Wrangler secrets**: For production, always use `wrangler secret put` instead of plain environment variables
6. **Audit access**: Regularly review who has access to production secrets

## Troubleshooting

### "Missing required environment variable"

**Problem**: Worker fails to start with missing variable error

**Solution**: 
1. Check `.dev.vars` file exists (development)
2. Verify variable is set in Cloudflare Dashboard (production)
3. Ensure variable name matches exactly (case-sensitive)

### "Invalid Clerk token"

**Problem**: Authentication fails with 401 errors

**Solution**:
1. Verify `CLERK_SECRET_KEY` is correct
2. Ensure you're using the right key for the environment (test vs live)
3. Check token hasn't expired
4. Verify Clerk application settings

### "CORS error"

**Problem**: Browser blocks requests due to CORS

**Solution**:
1. Verify `ALLOWED_ORIGINS` includes your frontend URL
2. Ensure no trailing slashes in URLs
3. Check protocol matches (http vs https)
4. Verify comma separation (no spaces)

### "Database connection failed"

**Problem**: Cannot connect to D1 database

**Solution**:
1. Check `wrangler.toml` has correct database binding
2. Verify `database_id` is correct
3. Ensure database exists: `wrangler d1 list`
4. Check database permissions

## Example Configuration Files

### .dev.vars (Development)

```bash
# Authentication
CLERK_SECRET_KEY=sk_test_abcdefghijklmnopqrstuvwxyz1234567890

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# Optional
LOG_LEVEL=debug
RATE_LIMIT_ENABLED=false
CACHE_ENABLED=false
```

### wrangler.toml (All Environments)

```toml
name = "soft-cream-erp-api"
main = "src/index.ts"
compatibility_date = "2024-01-01"

# D1 Database Binding
[[d1_databases]]
binding = "DB"
database_name = "soft-cream-erp"
database_id = "your-database-id-here"

# Development Environment
[env.development]
vars = { LOG_LEVEL = "debug" }

# Production Environment
[env.production]
vars = { 
  LOG_LEVEL = "warn",
  RATE_LIMIT_ENABLED = "true",
  CACHE_ENABLED = "true"
}
```

## Reference

For more information on Cloudflare Workers environment variables:
- [Wrangler Configuration](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [Environment Variables](https://developers.cloudflare.com/workers/configuration/environment-variables/)
- [Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
