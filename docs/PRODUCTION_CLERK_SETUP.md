# Clerk Production Setup Guide

This guide walks you through setting up Clerk authentication for production deployment.

## Prerequisites

- Clerk account (sign up at https://clerk.com)
- Production domain configured
- Access to your DNS settings

## Step 1: Create Production Application

1. Log in to your Clerk Dashboard (https://dashboard.clerk.com)
2. Click "Create Application" or select your existing application
3. Navigate to the production instance settings

## Step 2: Configure Production Instance

### Application Settings

1. Go to **Settings** → **General**
2. Set your production domain:
   - **Application Name**: Inventory ERP System (Production)
   - **Home URL**: `https://your-domain.com`

### Authentication Settings

1. Go to **User & Authentication** → **Email, Phone, Username**
2. Configure sign-in options:
   - ✅ Email address (required)
   - ✅ Password (required)
   - Optional: Phone number, Username

3. Go to **User & Authentication** → **Social Connections**
4. Configure OAuth providers if needed (Google, Microsoft, etc.)

### Session Settings

1. Go to **Sessions** → **Settings**
2. Configure session duration:
   - **Session lifetime**: 7 days (recommended)
   - **Inactivity timeout**: 1 day (recommended)

## Step 3: Get Production API Keys

1. Go to **API Keys** in the Clerk Dashboard
2. Copy the following keys:
   - **Publishable Key** (starts with `pk_live_`)
   - **Secret Key** (starts with `sk_live_`)

3. Add these to your `.env.production` file:
   ```env
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx
   CLERK_SECRET_KEY=sk_live_xxxxx
   ```

## Step 4: Configure Webhooks

Webhooks are used to sync user data from Clerk to your database.

### Create Webhook Endpoint

1. Go to **Webhooks** in the Clerk Dashboard
2. Click **Add Endpoint**
3. Configure the webhook:
   - **Endpoint URL**: `https://your-domain.com/api/webhooks/clerk`
   - **Subscribe to events**:
     - ✅ user.created
     - ✅ user.updated
     - ✅ user.deleted

4. Click **Create**

### Get Webhook Secret

1. After creating the webhook, copy the **Signing Secret** (starts with `whsec_`)
2. Add it to your `.env.production` file:
   ```env
   CLERK_WEBHOOK_SECRET=whsec_xxxxx
   ```

## Step 5: Configure Redirect URLs

1. Go to **Paths** in the Clerk Dashboard
2. Configure the following paths:
   - **Sign-in URL**: `/sign-in`
   - **Sign-up URL**: `/sign-up`
   - **After sign-in URL**: `/dashboard`
   - **After sign-up URL**: `/dashboard`

3. Add these to your `.env.production` file:
   ```env
   NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
   NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
   NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
   NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard
   ```

## Step 6: Configure CORS and Allowed Origins

1. Go to **Settings** → **Advanced**
2. Add your production domain to **Allowed Origins**:
   - `https://your-domain.com`
   - `https://www.your-domain.com` (if using www)

## Step 7: Set Up User Metadata

The application uses custom user metadata for roles and branch assignments.

### Public Metadata Schema

```json
{
  "role": "Admin | Manager | Cashier | Staff",
  "branch_id": "uuid-string"
}
```

### Configure Metadata in Clerk

1. Go to **User & Authentication** → **Metadata**
2. Enable **Public Metadata**
3. Document the schema for your team

## Step 8: Test Production Authentication

### Test Checklist

- [ ] User can sign up with email and password
- [ ] User receives verification email
- [ ] User can sign in after verification
- [ ] User is redirected to dashboard after sign-in
- [ ] Webhook successfully syncs user to database
- [ ] User role and branch are correctly assigned
- [ ] User can sign out
- [ ] Session persists across page refreshes
- [ ] Session expires after configured timeout

## Step 9: Configure Multi-Factor Authentication (Optional)

For enhanced security, enable MFA:

1. Go to **User & Authentication** → **Multi-factor**
2. Enable MFA options:
   - ✅ SMS verification
   - ✅ Authenticator app (TOTP)
3. Configure MFA policy:
   - **Optional**: Users can choose to enable MFA
   - **Required**: All users must enable MFA

## Step 10: Set Up Organization Support (Optional)

If you need multi-tenancy:

1. Go to **Organizations** in the Clerk Dashboard
2. Enable organizations
3. Configure organization settings
4. Update your application code to handle organizations

## Security Best Practices

### API Key Security

- ✅ Never commit API keys to version control
- ✅ Use environment variables for all keys
- ✅ Rotate keys regularly (every 90 days)
- ✅ Use different keys for development and production

### Webhook Security

- ✅ Always verify webhook signatures
- ✅ Use HTTPS for webhook endpoints
- ✅ Implement rate limiting on webhook endpoints
- ✅ Log all webhook events for auditing

### Session Security

- ✅ Use secure session cookies
- ✅ Enable HTTPS only
- ✅ Set appropriate session timeouts
- ✅ Implement session refresh logic

## Monitoring and Logging

### Clerk Dashboard Monitoring

1. Go to **Logs** in the Clerk Dashboard
2. Monitor:
   - Sign-in attempts
   - Failed authentications
   - Webhook deliveries
   - API usage

### Application Monitoring

Implement logging for:
- User authentication events
- Webhook processing
- Role-based access control checks
- Session management

## Troubleshooting

### Common Issues

**Issue**: Webhook not receiving events
- **Solution**: Check webhook URL is publicly accessible
- **Solution**: Verify webhook secret is correct
- **Solution**: Check Clerk Dashboard logs for delivery failures

**Issue**: Users can't sign in
- **Solution**: Verify API keys are correct
- **Solution**: Check allowed origins include your domain
- **Solution**: Ensure HTTPS is enabled

**Issue**: Role not syncing to database
- **Solution**: Check webhook handler is processing user.created events
- **Solution**: Verify database connection in webhook handler
- **Solution**: Check public metadata is set correctly

## Support

- Clerk Documentation: https://clerk.com/docs
- Clerk Support: support@clerk.com
- Clerk Discord: https://clerk.com/discord

## Checklist

Before going live, ensure:

- [ ] Production API keys configured
- [ ] Webhook endpoint created and tested
- [ ] Redirect URLs configured
- [ ] Allowed origins include production domain
- [ ] User metadata schema documented
- [ ] MFA configured (if required)
- [ ] Session settings configured
- [ ] Test user accounts created
- [ ] All authentication flows tested
- [ ] Monitoring and logging enabled
