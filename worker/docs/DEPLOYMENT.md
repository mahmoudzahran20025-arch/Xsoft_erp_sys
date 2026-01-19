# Cloudflare Worker Deployment Guide

## Overview

This guide covers deploying the Cloudflare Worker API from development to production. The deployment process uses Wrangler CLI and Cloudflare's global network.

## Prerequisites

Before deploying, ensure you have:

1. **Cloudflare Account**: Sign up at [cloudflare.com](https://cloudflare.com)
2. **Wrangler CLI**: Install globally
   ```bash
   npm install -g wrangler
   ```
3. **Authentication**: Login to Cloudflare
   ```bash
   wrangler login
   ```
4. **D1 Database**: Created and configured
5. **Environment Variables**: Prepared for production

## Deployment Environments

### Development

Local development environment using `wrangler dev`.

**Purpose**: Testing and development  
**Database**: Local D1 instance  
**URL**: `http://localhost:8787`

### Staging (Optional)

Pre-production environment for testing.

**Purpose**: Final testing before production  
**Database**: Staging D1 database  
**URL**: `https://your-worker-staging.your-subdomain.workers.dev`

### Production

Live production environment.

**Purpose**: Serving production traffic  
**Database**: Production D1 database  
**URL**: `https://your-worker.your-subdomain.workers.dev` or custom domain

## Pre-Deployment Checklist

- [ ] Code is tested and working locally
- [ ] All tests pass
- [ ] Database schema is up to date
- [ ] Environment variables are configured
- [ ] Clerk authentication is set up
- [ ] CORS origins are configured
- [ ] wrangler.toml is configured correctly
- [ ] Secrets are ready to be set

## Step-by-Step Deployment

### Step 1: Configure wrangler.toml

Ensure your `wrangler.toml` is properly configured:

```toml
name = "soft-cream-erp-api"
main = "src/index.ts"
compatibility_date = "2024-01-01"

# D1 Database Binding
[[d1_databases]]
binding = "DB"
database_name = "soft-cream-erp"
database_id = "your-production-database-id"

# Production Environment Variables
[env.production]
vars = { 
  LOG_LEVEL = "warn",
  RATE_LIMIT_ENABLED = "true",
  CACHE_ENABLED = "true",
  CACHE_TTL = "600"
}
```

### Step 2: Create Production Database

If you haven't already, create a production D1 database:

```bash
# Create database
wrangler d1 create soft-cream-erp

# Note the database_id from the output
# Update wrangler.toml with the database_id
```

### Step 3: Run Database Migrations

Apply your database schema to production:

```bash
# Navigate to worker directory
cd worker

# Run migrations
wrangler d1 migrations apply soft-cream-erp --remote
```

**Important**: Always test migrations on a staging database first!

### Step 4: Set Production Secrets

Set sensitive environment variables as secrets:

```bash
# Set Clerk secret key
wrangler secret put CLERK_SECRET_KEY
# Enter your production Clerk secret key when prompted

# Set allowed origins
wrangler secret put ALLOWED_ORIGINS
# Enter your production domain(s) when prompted
```

### Step 5: Deploy to Production

Deploy the worker:

```bash
# Deploy to production
wrangler deploy

# Or deploy to a specific environment
wrangler deploy --env production
```

### Step 6: Verify Deployment

Test the deployed worker:

```bash
# Check health endpoint
curl https://your-worker.your-subdomain.workers.dev/health

# Expected response:
# {"success":true,"data":{"status":"healthy","timestamp":"..."}}
```

### Step 7: Configure Custom Domain (Optional)

Add a custom domain for your API:

1. Go to Cloudflare Dashboard
2. Navigate to Workers & Pages
3. Select your worker
4. Go to Settings → Triggers
5. Click "Add Custom Domain"
6. Enter your domain (e.g., `api.yourdomain.com`)
7. Follow DNS configuration instructions

## Environment-Specific Deployments

### Deploy to Staging

```bash
# Deploy to staging environment
wrangler deploy --env staging

# Set staging secrets
wrangler secret put CLERK_SECRET_KEY --env staging
wrangler secret put ALLOWED_ORIGINS --env staging
```

### Deploy to Production

```bash
# Deploy to production environment
wrangler deploy --env production

# Set production secrets
wrangler secret put CLERK_SECRET_KEY --env production
wrangler secret put ALLOWED_ORIGINS --env production
```

## Rollback Strategy

### Quick Rollback

Cloudflare Workers support instant rollback:

1. Go to Cloudflare Dashboard
2. Navigate to Workers & Pages
3. Select your worker
4. Go to Deployments
5. Find the previous working version
6. Click "Rollback to this deployment"

### Manual Rollback

```bash
# Checkout previous version
git checkout <previous-commit>

# Redeploy
wrangler deploy
```

## Monitoring Deployment

### View Logs

```bash
# Tail production logs
wrangler tail

# Tail with filtering
wrangler tail --format pretty

# Tail specific environment
wrangler tail --env production
```

### Check Deployment Status

```bash
# List deployments
wrangler deployments list

# View deployment details
wrangler deployments view <deployment-id>
```

## Database Management

### Backup Database

```bash
# Export database
wrangler d1 export soft-cream-erp --remote --output backup.sql

# Store backup securely
```

### Restore Database

```bash
# Import from backup
wrangler d1 execute soft-cream-erp --remote --file backup.sql
```

### Run Queries

```bash
# Execute SQL query
wrangler d1 execute soft-cream-erp --remote --command "SELECT COUNT(*) FROM branches"
```

## CI/CD Integration

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Workers

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    name: Deploy
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: |
          cd worker
          npm install
      
      - name: Run tests
        run: |
          cd worker
          npm test
      
      - name: Deploy to Cloudflare Workers
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          workingDirectory: 'worker'
```

### Required Secrets

Add these secrets to your GitHub repository:

- `CLOUDFLARE_API_TOKEN`: Your Cloudflare API token
- `CLERK_SECRET_KEY`: Your Clerk secret key

### Get Cloudflare API Token

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Go to My Profile → API Tokens
3. Click "Create Token"
4. Use "Edit Cloudflare Workers" template
5. Copy the token and add to GitHub secrets

## Performance Optimization

### Enable Caching

```toml
[env.production.vars]
CACHE_ENABLED = "true"
CACHE_TTL = "600"
```

### Configure Rate Limiting

```toml
[env.production.vars]
RATE_LIMIT_ENABLED = "true"
RATE_LIMIT_MAX_REQUESTS = "1000"
```

### Database Optimization

1. **Add Indexes**: Ensure frequently queried columns have indexes
2. **Use Prepared Statements**: Drizzle ORM handles this automatically
3. **Limit Result Sets**: Always use pagination for large queries
4. **Cache Expensive Queries**: Use Cloudflare Cache API

## Security Considerations

### Production Checklist

- [ ] Use production Clerk keys (not test keys)
- [ ] Restrict CORS to production domains only
- [ ] Enable rate limiting
- [ ] Use HTTPS only (enforced by Cloudflare)
- [ ] Rotate secrets regularly
- [ ] Monitor error logs
- [ ] Set up alerts for failures
- [ ] Review access permissions

### Secrets Management

1. **Never commit secrets**: Keep `.dev.vars` out of version control
2. **Use Wrangler secrets**: Always use `wrangler secret put` for production
3. **Rotate regularly**: Update secrets every 90 days
4. **Audit access**: Review who has access to production secrets

## Troubleshooting

### Deployment Fails

**Problem**: `wrangler deploy` fails

**Solutions**:
1. Check you're logged in: `wrangler whoami`
2. Verify wrangler.toml syntax
3. Ensure database_id is correct
4. Check for TypeScript errors: `npm run build`

### Database Connection Fails

**Problem**: Worker can't connect to D1

**Solutions**:
1. Verify database exists: `wrangler d1 list`
2. Check database_id in wrangler.toml
3. Ensure migrations are applied
4. Verify binding name matches code

### Authentication Fails

**Problem**: All requests return 401

**Solutions**:
1. Verify CLERK_SECRET_KEY is set: `wrangler secret list`
2. Check you're using production Clerk key
3. Verify Clerk application settings
4. Test token locally first

### CORS Errors

**Problem**: Browser blocks requests

**Solutions**:
1. Verify ALLOWED_ORIGINS includes your domain
2. Check for trailing slashes (remove them)
3. Ensure protocol matches (https)
4. Test with curl to isolate browser issues

### High Latency

**Problem**: Slow API responses

**Solutions**:
1. Enable caching for expensive queries
2. Add database indexes
3. Implement pagination
4. Use Cloudflare Analytics to identify bottlenecks
5. Consider using Durable Objects for stateful operations

## Monitoring and Alerts

### Cloudflare Analytics

1. Go to Workers & Pages
2. Select your worker
3. View Analytics tab for:
   - Request volume
   - Error rates
   - Latency percentiles
   - Geographic distribution

### Set Up Alerts

1. Go to Notifications in Cloudflare Dashboard
2. Create alerts for:
   - High error rates
   - Increased latency
   - Deployment failures
   - Rate limit exceeded

### Log Aggregation

Consider integrating with external logging services:
- Datadog
- New Relic
- Sentry
- LogDNA

## Scaling Considerations

Cloudflare Workers automatically scale, but consider:

1. **Database Limits**: D1 has query limits per day
2. **Rate Limiting**: Adjust based on traffic patterns
3. **Caching Strategy**: Cache frequently accessed data
4. **Geographic Distribution**: Workers run globally automatically

## Cost Management

### Pricing Tiers

- **Free Tier**: 100,000 requests/day
- **Paid Plan**: $5/month for 10M requests

### Cost Optimization

1. Enable caching to reduce database queries
2. Implement efficient pagination
3. Use rate limiting to prevent abuse
4. Monitor usage in Cloudflare Dashboard

## Maintenance

### Regular Tasks

- **Weekly**: Review error logs
- **Monthly**: Check performance metrics
- **Quarterly**: Rotate secrets
- **As needed**: Apply security updates

### Update Deployment

```bash
# Pull latest changes
git pull origin main

# Install dependencies
cd worker
npm install

# Run tests
npm test

# Deploy
wrangler deploy
```

## Support and Resources

### Documentation

- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Wrangler CLI Docs](https://developers.cloudflare.com/workers/wrangler/)
- [D1 Database Docs](https://developers.cloudflare.com/d1/)

### Community

- [Cloudflare Community](https://community.cloudflare.com/)
- [Discord](https://discord.gg/cloudflaredev)
- [GitHub Discussions](https://github.com/cloudflare/workers-sdk/discussions)

### Getting Help

1. Check documentation first
2. Search community forums
3. Review GitHub issues
4. Contact Cloudflare support (paid plans)

## Appendix

### Useful Commands

```bash
# Login to Cloudflare
wrangler login

# List workers
wrangler deployments list

# View logs
wrangler tail

# List databases
wrangler d1 list

# Execute SQL
wrangler d1 execute <db-name> --remote --command "SELECT * FROM branches"

# Set secret
wrangler secret put <SECRET_NAME>

# List secrets
wrangler secret list

# Delete secret
wrangler secret delete <SECRET_NAME>

# Deploy
wrangler deploy

# Deploy to specific environment
wrangler deploy --env production
```

### Environment Variables Reference

See [ENV.md](./ENV.md) for complete environment variables documentation.

### API Reference

See [API.md](./API.md) for complete API documentation.
