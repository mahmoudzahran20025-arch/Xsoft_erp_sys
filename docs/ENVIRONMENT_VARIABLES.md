# Environment Variables Documentation

This document describes all environment variables used in the Inventory ERP System.

## Table of Contents

1. [Overview](#overview)
2. [Required Variables](#required-variables)
3. [Optional Variables](#optional-variables)
4. [Environment-Specific Variables](#environment-specific-variables)
5. [Security Best Practices](#security-best-practices)
6. [Validation](#validation)

## Overview

The application uses environment variables for configuration across different environments (development, staging, production). Variables are loaded from `.env.local` (development) or `.env.production` (production).

### File Structure

```
.env.example              # Template with placeholder values
.env.local                # Local development (gitignored)
.env.production.example   # Production template
.env.production           # Production values (gitignored)
```

## Required Variables

These variables MUST be set for the application to function.

### Clerk Authentication

#### `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`

- **Description**: Public key for Clerk authentication
- **Format**: `pk_test_xxxxx` (development) or `pk_live_xxxxx` (production)
- **Where to get**: Clerk Dashboard → API Keys
- **Example**: `pk_test_Y2xlcmsuZXhhbXBsZS5jb20k`
- **Public**: Yes (safe to expose in client-side code)

#### `CLERK_SECRET_KEY`

- **Description**: Secret key for Clerk authentication
- **Format**: `sk_test_xxxxx` (development) or `sk_live_xxxxx` (production)
- **Where to get**: Clerk Dashboard → API Keys
- **Example**: `sk_test_abcdefghijklmnopqrstuvwxyz123456`
- **Public**: No (server-side only)
- **Security**: Never commit to version control

#### `CLERK_WEBHOOK_SECRET`

- **Description**: Secret for verifying Clerk webhook signatures
- **Format**: `whsec_xxxxx`
- **Where to get**: Clerk Dashboard → Webhooks → Signing Secret
- **Example**: `whsec_abcdefghijklmnopqrstuvwxyz123456`
- **Public**: No (server-side only)
- **Security**: Rotate regularly

### Application URLs

#### `NEXT_PUBLIC_APP_URL`

- **Description**: Base URL of the application
- **Format**: Full URL with protocol
- **Development**: `http://localhost:3000`
- **Production**: `https://your-domain.com`
- **Example**: `https://inventory.example.com`
- **Public**: Yes
- **Usage**: Used for redirects, webhooks, and absolute URLs

### Cloudflare Configuration

#### `CLOUDFLARE_ACCOUNT_ID`

- **Description**: Your Cloudflare account ID
- **Format**: 32-character hexadecimal string
- **Where to get**: Cloudflare Dashboard → Account → Account ID
- **Example**: `a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6`
- **Public**: No
- **Usage**: Required for wrangler CLI operations

#### `CLOUDFLARE_D1_DATABASE_ID`

- **Description**: Production D1 database ID
- **Format**: UUID format
- **Where to get**: Created when setting up production database
- **Example**: `8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117`
- **Public**: No
- **Usage**: Database connection in production

#### `CLOUDFLARE_API_TOKEN`

- **Description**: API token for Cloudflare operations
- **Format**: Long alphanumeric string
- **Where to get**: Cloudflare Dashboard → My Profile → API Tokens
- **Example**: `abcdefghijklmnopqrstuvwxyz1234567890`
- **Public**: No
- **Security**: Use token with minimal required permissions
- **Permissions needed**:
  - D1: Edit
  - Pages: Edit
  - Workers: Edit

### Node Environment

#### `NODE_ENV`

- **Description**: Node.js environment mode
- **Format**: `development`, `production`, or `test`
- **Development**: `development`
- **Production**: `production`
- **Example**: `production`
- **Public**: Yes
- **Usage**: Controls behavior of frameworks and libraries

## Optional Variables

These variables enable additional features but are not required for basic functionality.

### Clerk Redirect URLs

#### `NEXT_PUBLIC_CLERK_SIGN_IN_URL`

- **Description**: Path to sign-in page
- **Default**: `/sign-in`
- **Example**: `/sign-in`
- **Public**: Yes

#### `NEXT_PUBLIC_CLERK_SIGN_UP_URL`

- **Description**: Path to sign-up page
- **Default**: `/sign-up`
- **Example**: `/sign-up`
- **Public**: Yes

#### `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL`

- **Description**: Redirect path after successful sign-in
- **Default**: `/dashboard`
- **Example**: `/dashboard`
- **Public**: Yes

#### `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`

- **Description**: Redirect path after successful sign-up
- **Default**: `/dashboard`
- **Example**: `/dashboard`
- **Public**: Yes

### Monitoring and Logging

#### `ENABLE_PERFORMANCE_MONITORING`

- **Description**: Enable performance monitoring
- **Format**: `true` or `false`
- **Default**: `true` in production, `false` in development
- **Example**: `true`
- **Public**: No
- **Usage**: Controls performance metric collection

#### `ENABLE_ERROR_TRACKING`

- **Description**: Enable error tracking
- **Format**: `true` or `false`
- **Default**: `true` in production, `false` in development
- **Example**: `true`
- **Public**: No
- **Usage**: Controls error reporting

#### `SENTRY_DSN`

- **Description**: Sentry Data Source Name for error tracking
- **Format**: URL format
- **Where to get**: Sentry Dashboard → Project Settings → Client Keys
- **Example**: `https://abc123@o123456.ingest.sentry.io/123456`
- **Public**: Yes (DSN is safe to expose)
- **Usage**: Send errors to Sentry for monitoring

#### `SENTRY_AUTH_TOKEN`

- **Description**: Sentry authentication token
- **Format**: Long alphanumeric string
- **Where to get**: Sentry Dashboard → Settings → Auth Tokens
- **Example**: `sntrys_abcdefghijklmnopqrstuvwxyz`
- **Public**: No
- **Usage**: Upload source maps to Sentry

#### `SENTRY_ORG`

- **Description**: Sentry organization slug
- **Format**: Lowercase alphanumeric with hyphens
- **Example**: `my-company`
- **Public**: Yes

#### `SENTRY_PROJECT`

- **Description**: Sentry project slug
- **Format**: Lowercase alphanumeric with hyphens
- **Example**: `inventory-erp`
- **Public**: Yes

### Feature Flags

#### `ENABLE_ANALYTICS`

- **Description**: Enable analytics tracking
- **Format**: `true` or `false`
- **Default**: `true` in production
- **Example**: `true`
- **Public**: No

#### `ENABLE_DEBUG_MODE`

- **Description**: Enable debug mode with verbose logging
- **Format**: `true` or `false`
- **Default**: `false`
- **Example**: `false`
- **Public**: No
- **Security**: Never enable in production

### Security

#### `SESSION_SECRET`

- **Description**: Secret for session encryption
- **Format**: Random string (minimum 32 characters)
- **Generation**: `openssl rand -base64 32`
- **Example**: `abcdefghijklmnopqrstuvwxyz1234567890abcdef`
- **Public**: No
- **Security**: Generate unique value, never reuse

#### `ENCRYPTION_KEY`

- **Description**: Key for encrypting sensitive data
- **Format**: Random string (minimum 32 characters)
- **Generation**: `openssl rand -base64 32`
- **Example**: `1234567890abcdefghijklmnopqrstuvwxyzabcdef`
- **Public**: No
- **Security**: Generate unique value, never reuse

### Cloudflare (Optional)

#### `CLOUDFLARE_ZONE_ID`

- **Description**: Zone ID for your domain
- **Format**: 32-character hexadecimal string
- **Where to get**: Cloudflare Dashboard → Domain → Overview → Zone ID
- **Example**: `a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6`
- **Public**: No
- **Usage**: Required for cache purging and DNS operations

## Environment-Specific Variables

### Development (.env.local)

```env
# Clerk - Test Keys
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxx
CLERK_SECRET_KEY=sk_test_xxxxx
CLERK_WEBHOOK_SECRET=whsec_xxxxx

# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development

# Cloudflare (for local D1)
CLOUDFLARE_ACCOUNT_ID=your-account-id
CLOUDFLARE_D1_DATABASE_ID=local-database-id
CLOUDFLARE_API_TOKEN=your-api-token

# Optional
ENABLE_PERFORMANCE_MONITORING=false
ENABLE_ERROR_TRACKING=false
ENABLE_DEBUG_MODE=true
```

### Production (.env.production)

```env
# Clerk - Live Keys
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx
CLERK_SECRET_KEY=sk_live_xxxxx
CLERK_WEBHOOK_SECRET=whsec_xxxxx

# Application
NEXT_PUBLIC_APP_URL=https://your-domain.com
NODE_ENV=production

# Cloudflare
CLOUDFLARE_ACCOUNT_ID=your-account-id
CLOUDFLARE_D1_DATABASE_ID=production-database-id
CLOUDFLARE_API_TOKEN=your-api-token
CLOUDFLARE_ZONE_ID=your-zone-id

# Security
SESSION_SECRET=your-secure-random-secret
ENCRYPTION_KEY=your-secure-encryption-key

# Monitoring
ENABLE_PERFORMANCE_MONITORING=true
ENABLE_ERROR_TRACKING=true
SENTRY_DSN=https://abc123@o123456.ingest.sentry.io/123456
SENTRY_AUTH_TOKEN=sntrys_xxxxx
SENTRY_ORG=your-org
SENTRY_PROJECT=inventory-erp

# Feature Flags
ENABLE_ANALYTICS=true
ENABLE_DEBUG_MODE=false
```

## Security Best Practices

### 1. Never Commit Secrets

```gitignore
# .gitignore
.env.local
.env.production
.env*.local
```

### 2. Use Different Keys Per Environment

- Development: Use test/development keys
- Staging: Use separate staging keys
- Production: Use production keys only

### 3. Rotate Keys Regularly

- API keys: Every 90 days
- Webhook secrets: Every 90 days
- Session secrets: Every 180 days

### 4. Limit Token Permissions

When creating Cloudflare API tokens:
- Use minimal required permissions
- Set IP restrictions if possible
- Set expiration dates

### 5. Secure Storage

- Use environment variable management tools
- Encrypt secrets at rest
- Use secret management services (e.g., Cloudflare Workers Secrets)

### 6. Access Control

- Limit who can access production secrets
- Use role-based access control
- Audit secret access regularly

## Validation

### Automatic Validation

The application validates required environment variables on startup:

```typescript
// lib/config.ts
const requiredEnvVars = [
  'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
  'CLERK_SECRET_KEY',
  'NEXT_PUBLIC_APP_URL',
]

requiredEnvVars.forEach((varName) => {
  if (!process.env[varName]) {
    throw new Error(`Missing required environment variable: ${varName}`)
  }
})
```

### Manual Validation

Check environment variables:

```powershell
# Check if all required variables are set
pnpm deploy:dry-run

# Verify specific variable
echo $env:NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
```

### Health Check

The health check endpoint verifies environment configuration:

```powershell
curl https://your-domain.com/api/health
```

## Troubleshooting

### Issue: Variable Not Found

**Symptoms**: Application fails to start or features don't work

**Solutions**:
1. Check variable name spelling
2. Verify file name (`.env.local` vs `.env.production`)
3. Restart development server after changes
4. Check for typos in variable values

### Issue: Wrong Environment

**Symptoms**: Using test keys in production or vice versa

**Solutions**:
1. Verify `NODE_ENV` is set correctly
2. Check which `.env` file is being loaded
3. Use environment-specific files
4. Verify in Cloudflare Dashboard → Pages → Settings → Environment Variables

### Issue: Clerk Authentication Fails

**Symptoms**: Users can't log in

**Solutions**:
1. Verify `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` starts with correct prefix
2. Check `CLERK_SECRET_KEY` matches environment
3. Verify keys are from same Clerk application
4. Check Clerk Dashboard for key status

## Getting Help

- **Missing Variable**: Check this documentation
- **Invalid Value**: Verify format in this document
- **Security Concern**: Contact security team
- **Clerk Issues**: https://clerk.com/support
- **Cloudflare Issues**: https://support.cloudflare.com

---

**Last Updated**: January 19, 2026
**Version**: 1.0.0
