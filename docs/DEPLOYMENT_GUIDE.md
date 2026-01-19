# Production Deployment Guide

This comprehensive guide walks you through deploying the Inventory ERP System to production on Cloudflare Pages with D1 database.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Pre-Deployment Checklist](#pre-deployment-checklist)
3. [Environment Setup](#environment-setup)
4. [Database Setup](#database-setup)
5. [Clerk Authentication Setup](#clerk-authentication-setup)
6. [Cloudflare Pages Deployment](#cloudflare-pages-deployment)
7. [Post-Deployment Verification](#post-deployment-verification)
8. [Monitoring and Maintenance](#monitoring-and-maintenance)
9. [Rollback Procedures](#rollback-procedures)
10. [Troubleshooting](#troubleshooting)

## Prerequisites

Before starting the deployment process, ensure you have:

- [ ] Cloudflare account with Pages and D1 access
- [ ] Clerk account for authentication
- [ ] Domain name configured (optional but recommended)
- [ ] Node.js 18+ and pnpm installed locally
- [ ] Git repository with the application code
- [ ] Access to production environment variables
- [ ] Backup of any existing data

### Required Tools

```powershell
# Check Node.js version
node --version  # Should be 18.x or higher

# Check pnpm
pnpm --version

# Install wrangler CLI globally
npm install -g wrangler

# Login to Cloudflare
wrangler login
```

## Pre-Deployment Checklist

### Code Quality

- [ ] All tests passing (`pnpm test`)
- [ ] No TypeScript errors (`pnpm build`)
- [ ] Code linted and formatted (`pnpm lint`, `pnpm format`)
- [ ] No console.log statements in production code
- [ ] Environment variables documented

### Security

- [ ] All API keys rotated for production
- [ ] Webhook secrets generated
- [ ] CORS settings configured
- [ ] Rate limiting implemented
- [ ] SQL injection prevention verified

### Performance

- [ ] Database indexes created
- [ ] Image optimization enabled
- [ ] Bundle size optimized
- [ ] Caching strategy implemented
- [ ] CDN configured

### Documentation

- [ ] README updated
- [ ] API documentation current
- [ ] Environment variables documented
- [ ] Deployment runbook created
- [ ] User guide prepared

## Environment Setup

### Step 1: Create Production Environment File

```powershell
# Copy the example file
Copy-Item .env.production.example .env.production

# Edit the file with your production values
notepad .env.production
```

### Step 2: Configure Production Variables

Edit `.env.production` with your actual production values:

```env
# Clerk Authentication - Production
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx
CLERK_SECRET_KEY=sk_live_xxxxx
CLERK_WEBHOOK_SECRET=whsec_xxxxx

# Cloudflare
CLOUDFLARE_ACCOUNT_ID=your-account-id
CLOUDFLARE_D1_DATABASE_ID=your-database-id
CLOUDFLARE_API_TOKEN=your-api-token

# Application
NEXT_PUBLIC_APP_URL=https://your-domain.com
NODE_ENV=production
```

### Step 3: Verify Environment Variables

```powershell
# Run the dry-run deployment to verify configuration
pnpm deploy:dry-run
```

## Database Setup

### Step 1: Create Production Database

```powershell
# Run the database setup script
pnpm db:setup:production
```

This script will:
1. Create a new D1 database named `inventory-erp-production`
2. Display the database ID
3. Provide next steps

### Step 2: Update Configuration

Copy the database ID from the output and update:

1. **wrangler.production.toml**:
   ```toml
   [[d1_databases]]
   binding = "DB"
   database_name = "inventory-erp-production"
   database_id = "PASTE_DATABASE_ID_HERE"
   ```

2. **.env.production**:
   ```env
   CLOUDFLARE_D1_DATABASE_ID=PASTE_DATABASE_ID_HERE
   ```

### Step 3: Run Migrations

```powershell
# Apply database migrations to production
pnpm db:migrate:remote

# Apply database views
pnpm db:views:remote
```

### Step 4: Verify Database

```powershell
# Check database tables
wrangler d1 execute inventory-erp-production --remote --command "SELECT name FROM sqlite_master WHERE type='table'"

# Check views
wrangler d1 execute inventory-erp-production --remote --command "SELECT name FROM sqlite_master WHERE type='view'"
```

### Step 5: Seed Initial Data (Optional)

If you need to seed initial data:

```powershell
# Create a seed script for production
wrangler d1 execute inventory-erp-production --remote --file=db/seed-production.sql
```

## Clerk Authentication Setup

Follow the detailed guide in [PRODUCTION_CLERK_SETUP.md](./PRODUCTION_CLERK_SETUP.md).

### Quick Steps:

1. Create production Clerk application
2. Configure authentication methods
3. Get production API keys
4. Setup webhook endpoint
5. Configure redirect URLs
6. Test authentication flow

## Cloudflare Pages Deployment

### Method 1: Automated Deployment (Recommended)

```powershell
# Run the deployment script
pnpm deploy:production
```

This script will:
1. Run pre-deployment checks
2. Run tests
3. Build the application
4. Deploy to Cloudflare Pages
5. Verify deployment

### Method 2: Manual Deployment

#### Step 1: Build Application

```powershell
# Set production environment
$env:NODE_ENV = "production"

# Build the application
pnpm build
```

#### Step 2: Deploy to Cloudflare Pages

```powershell
# Deploy using wrangler
wrangler pages deploy .next --project-name=inventory-erp-system-production
```

#### Step 3: Configure Custom Domain (Optional)

1. Go to Cloudflare Dashboard → Pages
2. Select your project
3. Go to "Custom domains"
4. Add your domain
5. Update DNS records as instructed

### Method 3: Git Integration (Continuous Deployment)

1. **Connect Repository**:
   - Go to Cloudflare Dashboard → Pages
   - Click "Create a project"
   - Connect your Git repository (GitHub, GitLab, etc.)

2. **Configure Build Settings**:
   - Build command: `pnpm build`
   - Build output directory: `.next`
   - Root directory: `/`
   - Node version: `18`

3. **Set Environment Variables**:
   - Add all variables from `.env.production`
   - Ensure sensitive values are encrypted

4. **Enable Automatic Deployments**:
   - Production branch: `main`
   - Preview branches: `develop`, `staging`

## Post-Deployment Verification

### Step 1: Health Check

```powershell
# Check application health
curl https://your-domain.com/api/health

# Expected response:
# {
#   "status": "healthy",
#   "timestamp": "2026-01-19T...",
#   "checks": {
#     "database": "ok",
#     "environment": "ok"
#   }
# }
```

### Step 2: Detailed Health Check

```powershell
# Check detailed health (requires authentication)
curl https://your-domain.com/api/health/detailed
```

### Step 3: Test Critical Flows

- [ ] User registration and login
- [ ] Dashboard loads correctly
- [ ] Database queries work
- [ ] File uploads work (if applicable)
- [ ] Webhooks receive events
- [ ] Notifications send correctly

### Step 4: Performance Testing

```powershell
# Test page load times
curl -w "@curl-format.txt" -o /dev/null -s https://your-domain.com

# Check Lighthouse scores
# Use Chrome DevTools or web.dev/measure
```

### Step 5: Security Verification

- [ ] HTTPS enabled
- [ ] Security headers present
- [ ] CORS configured correctly
- [ ] Rate limiting active
- [ ] Authentication working

## Monitoring and Maintenance

### Application Monitoring

1. **Health Checks**:
   - Set up automated health checks (every 5 minutes)
   - Monitor `/api/health` endpoint
   - Alert on failures

2. **Error Tracking**:
   - Monitor `/api/monitoring/errors`
   - Set up alerts for critical errors
   - Review error logs daily

3. **Performance Monitoring**:
   - Monitor `/api/monitoring/performance`
   - Track slow queries
   - Optimize bottlenecks

### Cloudflare Analytics

1. Go to Cloudflare Dashboard → Analytics
2. Monitor:
   - Request volume
   - Error rates
   - Response times
   - Geographic distribution

### Database Monitoring

```powershell
# Check database size
wrangler d1 info inventory-erp-production

# Monitor query performance
# Review slow query logs in monitoring dashboard
```

### Log Management

1. **Application Logs**:
   - View in Cloudflare Dashboard → Pages → Logs
   - Filter by severity
   - Export for analysis

2. **Database Logs**:
   - Monitor query logs
   - Track slow queries
   - Review failed queries

### Backup Strategy

```powershell
# Export database backup
wrangler d1 export inventory-erp-production --remote --output=backup-$(Get-Date -Format "yyyy-MM-dd").sql

# Schedule regular backups (daily recommended)
# Use Windows Task Scheduler or CI/CD pipeline
```

## Rollback Procedures

### Quick Rollback

If you need to quickly rollback to a previous version:

```powershell
# List recent deployments
wrangler pages deployments list --project-name=inventory-erp-system-production

# Rollback to specific deployment
wrangler pages deployments rollback <DEPLOYMENT_ID> --project-name=inventory-erp-system-production
```

### Database Rollback

```powershell
# Restore from backup
wrangler d1 execute inventory-erp-production --remote --file=backup-2026-01-18.sql
```

### Full Rollback Procedure

1. **Identify Issue**:
   - Check error logs
   - Review recent changes
   - Determine scope of impact

2. **Communicate**:
   - Notify team
   - Update status page
   - Inform affected users

3. **Execute Rollback**:
   - Rollback application deployment
   - Rollback database if needed
   - Clear caches

4. **Verify**:
   - Test critical flows
   - Check health endpoints
   - Monitor error rates

5. **Post-Mortem**:
   - Document what went wrong
   - Identify root cause
   - Implement preventive measures

## Troubleshooting

### Common Issues

#### Issue: Build Fails

**Symptoms**: Build process exits with errors

**Solutions**:
```powershell
# Clear cache and rebuild
Remove-Item -Recurse -Force .next
pnpm build

# Check for TypeScript errors
pnpm tsc --noEmit

# Check for dependency issues
Remove-Item -Recurse -Force node_modules
pnpm install
```

#### Issue: Database Connection Fails

**Symptoms**: Health check shows database error

**Solutions**:
1. Verify database ID in wrangler.production.toml
2. Check database exists:
   ```powershell
   wrangler d1 list
   ```
3. Verify migrations applied:
   ```powershell
   wrangler d1 migrations list inventory-erp-production --remote
   ```

#### Issue: Authentication Not Working

**Symptoms**: Users can't log in

**Solutions**:
1. Verify Clerk API keys in environment variables
2. Check webhook endpoint is accessible
3. Verify redirect URLs in Clerk dashboard
4. Check CORS settings

#### Issue: Slow Performance

**Symptoms**: Pages load slowly

**Solutions**:
1. Check database query performance
2. Review slow query logs
3. Verify caching is enabled
4. Check CDN configuration
5. Optimize database indexes

#### Issue: Webhook Not Receiving Events

**Symptoms**: User sync not working

**Solutions**:
1. Verify webhook URL is correct
2. Check webhook secret matches
3. Review Clerk webhook logs
4. Test webhook endpoint manually:
   ```powershell
   curl -X POST https://your-domain.com/api/webhooks/clerk \
     -H "Content-Type: application/json" \
     -d '{"type":"user.created","data":{}}'
   ```

### Getting Help

- **Cloudflare Support**: https://support.cloudflare.com
- **Clerk Support**: https://clerk.com/support
- **Project Issues**: Create an issue in the repository
- **Emergency Contact**: [Your team's contact information]

## Deployment Checklist

Use this checklist for each deployment:

### Pre-Deployment

- [ ] All tests passing
- [ ] Code reviewed and approved
- [ ] Environment variables updated
- [ ] Database migrations ready
- [ ] Backup created
- [ ] Team notified

### Deployment

- [ ] Build successful
- [ ] Deployment completed
- [ ] Health check passing
- [ ] Database migrations applied
- [ ] Webhooks configured

### Post-Deployment

- [ ] Critical flows tested
- [ ] Performance verified
- [ ] Error monitoring active
- [ ] Team notified of completion
- [ ] Documentation updated

## Maintenance Schedule

### Daily

- Review error logs
- Check performance metrics
- Monitor user feedback

### Weekly

- Review slow queries
- Check disk usage
- Update dependencies (security patches)

### Monthly

- Full backup verification
- Performance optimization review
- Security audit
- Dependency updates

### Quarterly

- Disaster recovery drill
- Capacity planning review
- Security penetration testing
- Documentation review

## Support and Resources

- **Documentation**: `/docs` directory
- **API Reference**: `/docs/API.md`
- **User Guide**: `/docs/USER_GUIDE.md`
- **Runbook**: `/docs/RUNBOOK.md`
- **Cloudflare Docs**: https://developers.cloudflare.com
- **Next.js Docs**: https://nextjs.org/docs

---

**Last Updated**: January 19, 2026
**Version**: 1.0.0
