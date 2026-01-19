# Operations Runbook

This runbook provides step-by-step procedures for common operational tasks and incident response.

## Table of Contents

1. [Emergency Contacts](#emergency-contacts)
2. [System Architecture Overview](#system-architecture-overview)
3. [Common Operations](#common-operations)
4. [Incident Response](#incident-response)
5. [Performance Issues](#performance-issues)
6. [Database Issues](#database-issues)
7. [Authentication Issues](#authentication-issues)
8. [Monitoring and Alerts](#monitoring-and-alerts)

## Emergency Contacts

### On-Call Rotation

| Role | Primary | Backup | Contact |
|------|---------|--------|---------|
| System Admin | [Name] | [Name] | [Phone/Email] |
| Database Admin | [Name] | [Name] | [Phone/Email] |
| Security Lead | [Name] | [Name] | [Phone/Email] |
| Product Owner | [Name] | [Name] | [Phone/Email] |

### External Contacts

- **Cloudflare Support**: https://support.cloudflare.com
- **Clerk Support**: support@clerk.com
- **Emergency Hotline**: [Your emergency number]

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Cloudflare Edge Network                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Pages (App)  │  │  D1 Database │  │  R2 Storage  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
                    ┌──────────────────┐
                    │ Clerk Auth       │
                    └──────────────────┘
```

### Key Components

- **Frontend**: Next.js 14 on Cloudflare Pages
- **Database**: Cloudflare D1 (SQLite at edge)
- **Authentication**: Clerk
- **Storage**: Cloudflare R2 (if used)
- **Monitoring**: Built-in health checks + Cloudflare Analytics

## Common Operations

### 1. Deploy New Version

```powershell
# Standard deployment
pnpm deploy:production

# With specific checks
pnpm test                    # Run tests first
pnpm build                   # Build locally
pnpm deploy:dry-run          # Verify configuration
pnpm deploy:production       # Deploy
```

**Expected Duration**: 5-10 minutes

**Rollback**: See [Rollback Procedure](#rollback-procedure)

### 2. Database Backup

```powershell
# Create backup
wrangler d1 export inventory-erp-production --remote --output=backup-$(Get-Date -Format "yyyy-MM-dd-HHmm").sql

# Verify backup
Get-Content backup-*.sql | Select-Object -First 10

# Store backup securely
# Upload to secure storage location
```

**Frequency**: Daily (automated)

**Retention**: 30 days

### 3. Database Restore

```powershell
# List available backups
Get-ChildItem backup-*.sql | Sort-Object LastWriteTime -Descending

# Restore from backup
wrangler d1 execute inventory-erp-production --remote --file=backup-2026-01-19.sql

# Verify restore
wrangler d1 execute inventory-erp-production --remote --command "SELECT COUNT(*) FROM users"
```

**Warning**: This will overwrite current data. Ensure you have a backup of current state.

### 4. Apply Database Migration

```powershell
# Generate migration
pnpm db:generate

# Review migration file
Get-Content db/migrations/XXXX_migration_name.sql

# Apply to production
pnpm db:migrate:remote

# Verify migration
wrangler d1 migrations list inventory-erp-production --remote
```

### 5. Rotate API Keys

#### Clerk Keys

1. Generate new keys in Clerk Dashboard
2. Update `.env.production`
3. Deploy with new keys
4. Verify authentication works
5. Revoke old keys

#### Cloudflare API Token

1. Generate new token in Cloudflare Dashboard
2. Update in CI/CD or local environment
3. Test deployment
4. Revoke old token

### 6. Clear Cache

```powershell
# Clear Cloudflare cache
wrangler pages deployment tail --project-name=inventory-erp-system-production

# Purge specific URLs
# Use Cloudflare Dashboard → Caching → Purge Cache
```

### 7. View Logs

```powershell
# Real-time logs
wrangler pages deployment tail --project-name=inventory-erp-system-production

# Filter by level
wrangler pages deployment tail --project-name=inventory-erp-system-production --level=error

# Export logs
# Use Cloudflare Dashboard → Analytics → Logs
```

### 8. Check System Health

```powershell
# Basic health check
curl https://your-domain.com/api/health

# Detailed health check (requires auth)
curl https://your-domain.com/api/health/detailed -H "Authorization: Bearer $TOKEN"

# Check specific components
curl https://your-domain.com/api/health | jq '.checks'
```

## Incident Response

### Severity Levels

| Level | Description | Response Time | Example |
|-------|-------------|---------------|---------|
| P0 - Critical | Complete outage | 15 minutes | Site down, database unavailable |
| P1 - High | Major feature broken | 1 hour | Authentication failing, data loss |
| P2 - Medium | Minor feature broken | 4 hours | Report not loading, slow performance |
| P3 - Low | Cosmetic issue | 1 business day | UI glitch, typo |

### Incident Response Procedure

#### 1. Detection

- Monitor alerts
- User reports
- Health check failures
- Performance degradation

#### 2. Assessment

```powershell
# Check system health
curl https://your-domain.com/api/health

# Check error logs
wrangler pages deployment tail --project-name=inventory-erp-system-production --level=error

# Check database
wrangler d1 execute inventory-erp-production --remote --command "SELECT 1"

# Check recent deployments
wrangler pages deployments list --project-name=inventory-erp-system-production
```

#### 3. Communication

- Update status page
- Notify stakeholders
- Create incident channel
- Document timeline

#### 4. Mitigation

Choose appropriate action:

- **Rollback**: If caused by recent deployment
- **Hotfix**: If quick fix available
- **Workaround**: If temporary solution exists
- **Scale**: If capacity issue

#### 5. Resolution

- Implement fix
- Verify resolution
- Monitor for recurrence
- Update documentation

#### 6. Post-Mortem

- Document incident
- Identify root cause
- Create action items
- Update runbook

### Rollback Procedure

```powershell
# 1. List recent deployments
wrangler pages deployments list --project-name=inventory-erp-system-production

# 2. Identify last known good deployment
# Note the deployment ID

# 3. Rollback
wrangler pages deployments rollback <DEPLOYMENT_ID> --project-name=inventory-erp-system-production

# 4. Verify rollback
curl https://your-domain.com/api/health

# 5. If database changes were made, restore from backup
wrangler d1 execute inventory-erp-production --remote --file=backup-before-deployment.sql

# 6. Clear cache
# Use Cloudflare Dashboard → Caching → Purge Cache

# 7. Notify team
# Send notification that rollback is complete
```

## Performance Issues

### Symptom: Slow Page Load

**Investigation**:

```powershell
# Check performance metrics
curl https://your-domain.com/api/monitoring/performance

# Check slow queries
curl https://your-domain.com/api/health/detailed | jq '.queries.slowestQueries'

# Check Cloudflare Analytics
# Dashboard → Analytics → Performance
```

**Common Causes**:

1. **Slow Database Queries**
   - Review query logs
   - Add missing indexes
   - Optimize complex queries

2. **Large Bundle Size**
   - Analyze bundle with `pnpm build`
   - Implement code splitting
   - Optimize imports

3. **Network Issues**
   - Check CDN configuration
   - Verify edge caching
   - Review TTFB metrics

**Resolution**:

```powershell
# Add database index
wrangler d1 execute inventory-erp-production --remote --command "CREATE INDEX idx_name ON table(column)"

# Clear cache
# Cloudflare Dashboard → Caching → Purge Cache

# Deploy optimized build
pnpm build
pnpm deploy:production
```

### Symptom: High Error Rate

**Investigation**:

```powershell
# Check error logs
curl https://your-domain.com/api/monitoring/errors

# Check error patterns
wrangler pages deployment tail --project-name=inventory-erp-system-production --level=error

# Check recent changes
git log --oneline -10
```

**Common Causes**:

1. **Code Errors**
   - Review error stack traces
   - Check recent deployments
   - Verify environment variables

2. **Database Issues**
   - Check database connectivity
   - Verify migrations applied
   - Review query errors

3. **External Service Issues**
   - Check Clerk status
   - Verify API endpoints
   - Review webhook logs

**Resolution**:

- Rollback if caused by recent deployment
- Hotfix if specific bug identified
- Contact external service support if needed

## Database Issues

### Issue: Database Connection Timeout

**Symptoms**:
- Health check fails
- Database queries timeout
- Users see error messages

**Investigation**:

```powershell
# Check database status
wrangler d1 info inventory-erp-production

# Test connection
wrangler d1 execute inventory-erp-production --remote --command "SELECT 1"

# Check query logs
curl https://your-domain.com/api/health/detailed | jq '.queries'
```

**Resolution**:

1. Verify database exists and is accessible
2. Check Cloudflare status page
3. Review recent migrations
4. Contact Cloudflare support if persistent

### Issue: Database Full

**Symptoms**:
- Write operations fail
- "Database full" errors

**Investigation**:

```powershell
# Check database size
wrangler d1 info inventory-erp-production

# Check table sizes
wrangler d1 execute inventory-erp-production --remote --command "SELECT name, SUM(pgsize) as size FROM dbstat GROUP BY name ORDER BY size DESC"
```

**Resolution**:

1. Archive old data
2. Delete unnecessary records
3. Optimize database
4. Consider upgrading plan

### Issue: Slow Queries

**Investigation**:

```powershell
# Get slow query report
curl https://your-domain.com/api/health/detailed | jq '.queries.slowestQueries'

# Analyze query plan
wrangler d1 execute inventory-erp-production --remote --command "EXPLAIN QUERY PLAN SELECT ..."
```

**Resolution**:

```powershell
# Add missing index
wrangler d1 execute inventory-erp-production --remote --command "CREATE INDEX idx_name ON table(column)"

# Optimize query
# Rewrite query to use indexes
# Reduce joins
# Add WHERE clauses
```

## Authentication Issues

### Issue: Users Can't Log In

**Investigation**:

```powershell
# Check Clerk status
# Visit https://status.clerk.com

# Verify API keys
# Check .env.production has correct keys

# Test authentication endpoint
curl https://your-domain.com/api/auth/me

# Check webhook logs
# Clerk Dashboard → Webhooks → Logs
```

**Resolution**:

1. Verify Clerk API keys are correct
2. Check allowed origins in Clerk dashboard
3. Verify redirect URLs configured
4. Test with different user account
5. Contact Clerk support if needed

### Issue: Webhook Not Working

**Investigation**:

```powershell
# Check webhook endpoint
curl -X POST https://your-domain.com/api/webhooks/clerk \
  -H "Content-Type: application/json" \
  -d '{"type":"user.created","data":{}}'

# Check webhook logs in Clerk Dashboard
# Webhooks → Select webhook → Logs

# Check application logs
wrangler pages deployment tail --project-name=inventory-erp-system-production
```

**Resolution**:

1. Verify webhook URL is correct
2. Check webhook secret matches
3. Ensure endpoint is publicly accessible
4. Review webhook handler code
5. Test with Clerk webhook testing tool

## Monitoring and Alerts

### Health Check Monitoring

Set up automated monitoring:

```powershell
# Example using curl in scheduled task
curl -f https://your-domain.com/api/health || echo "Health check failed" | mail -s "Alert" admin@example.com
```

**Recommended Tools**:
- UptimeRobot
- Pingdom
- StatusCake
- Cloudflare Health Checks

### Alert Thresholds

| Metric | Warning | Critical |
|--------|---------|----------|
| Response Time | > 1s | > 3s |
| Error Rate | > 1% | > 5% |
| Database Query Time | > 500ms | > 2s |
| Uptime | < 99.9% | < 99% |

### Log Analysis

```powershell
# Count errors by type
wrangler pages deployment tail --project-name=inventory-erp-system-production --level=error | grep -o "Error: [^"]*" | sort | uniq -c

# Find slow operations
curl https://your-domain.com/api/monitoring/performance | jq '.slowestOperations'

# Check error trends
curl https://your-domain.com/api/monitoring/errors | jq '.bySeverity'
```

## Maintenance Windows

### Scheduled Maintenance

**Frequency**: Monthly (first Sunday, 2:00 AM - 4:00 AM UTC)

**Procedure**:

1. **Pre-Maintenance** (1 week before):
   - Notify users
   - Update status page
   - Create backup
   - Test changes in staging

2. **During Maintenance**:
   - Enable maintenance mode
   - Apply updates
   - Run migrations
   - Verify functionality
   - Disable maintenance mode

3. **Post-Maintenance**:
   - Monitor for issues
   - Update documentation
   - Notify users of completion

### Emergency Maintenance

For critical security patches or urgent fixes:

1. Assess urgency and impact
2. Notify stakeholders (minimum 1 hour notice if possible)
3. Create backup
4. Apply fix
5. Verify and monitor
6. Document changes

## Useful Commands Reference

```powershell
# Deployment
pnpm deploy:production
pnpm deploy:dry-run

# Database
wrangler d1 list
wrangler d1 info inventory-erp-production
wrangler d1 execute inventory-erp-production --remote --command "SQL"
wrangler d1 export inventory-erp-production --remote --output=backup.sql
pnpm db:migrate:remote

# Logs
wrangler pages deployment tail --project-name=inventory-erp-system-production
wrangler pages deployment tail --project-name=inventory-erp-system-production --level=error

# Deployments
wrangler pages deployments list --project-name=inventory-erp-system-production
wrangler pages deployments rollback <ID> --project-name=inventory-erp-system-production

# Health Checks
curl https://your-domain.com/api/health
curl https://your-domain.com/api/health/detailed
curl https://your-domain.com/api/monitoring/errors
curl https://your-domain.com/api/monitoring/performance
```

---

**Last Updated**: January 19, 2026
**Version**: 1.0.0
**Maintained By**: Operations Team
