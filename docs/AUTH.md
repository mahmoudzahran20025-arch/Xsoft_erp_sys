# Authentication and Authorization

This document describes the authentication and authorization system implemented in the Inventory ERP System.

## Overview

The system uses **Clerk** for authentication and implements a custom role-based access control (RBAC) system for authorization.

## Requirements

- **1.1**: Clerk authentication service integration
- **1.2**: User synchronization from Clerk to local database
- **1.3**: Four role types: Admin, Manager, Cashier, Staff
- **1.4**: Credential verification through Clerk
- **1.6**: Redirect unauthenticated users to login
- **1.7-1.10**: Role-based access control

## Architecture

### Authentication Flow

1. User signs in through Clerk
2. Clerk middleware protects routes
3. User data is synced to local database via webhook
4. User role and permissions are stored in database

### Authorization Flow

1. User makes a request
2. System checks user role from database
3. System validates permissions based on role
4. Access is granted or denied

## User Roles

### Admin
- **Full system access**
- Can manage users, branches, products, inventory, documents, sales, shifts, attendance, tasks, reports, settings, and audit logs

### Manager
- **Approval workflows and reports**
- Can manage products, inventory, documents (with approval), sales, shifts, attendance, tasks, and reports
- Cannot manage users or system settings

### Cashier
- **POS and own cash shifts only**
- Can view products and inventory
- Can create sales and manage own cash shifts
- Can view own attendance

### Staff
- **Task management and attendance only**
- Can view and update assigned tasks
- Can view own attendance

## Permission System

Permissions are defined in `lib/auth.ts` using the format `resource:action`:

```typescript
// Examples
'users:read'      // Can view users
'users:write'     // Can create/update users
'products:delete' // Can delete products
'documents:approve' // Can approve documents
```

## Server-Side Usage

### Require Authentication

```typescript
import { requireAuth } from '@/lib/auth'

export async function GET() {
  await requireAuth() // Redirects to /sign-in if not authenticated
  // ... rest of handler
}
```

### Require Specific Role

```typescript
import { requireRole } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET(req: Request) {
  const db = getDb(req.env.DB)
  const user = await requireRole(db, ['Admin', 'Manager'])
  // Only Admin and Manager can access this
}
```

### Check Permission

```typescript
import { hasPermission } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function POST(req: Request) {
  const db = getDb(req.env.DB)
  const canApprove = await hasPermission(db, 'documents:approve')
  
  if (!canApprove) {
    return new Response('Forbidden', { status: 403 })
  }
}
```

### Require Permission

```typescript
import { requirePermission } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function DELETE(req: Request) {
  const db = getDb(req.env.DB)
  await requirePermission(db, 'products:delete')
  // Only users with products:delete permission can access
}
```

## Client-Side Usage

### Use Current User Hook

```typescript
'use client'
import { useCurrentUser } from '@/lib/hooks/use-auth'

export function MyComponent() {
  const { user, loading } = useCurrentUser()
  
  if (loading) return <div>Loading...</div>
  if (!user) return <div>Not authenticated</div>
  
  return <div>Welcome {user.full_name}</div>
}
```

### Check Permission

```typescript
'use client'
import { usePermission } from '@/lib/hooks/use-auth'

export function DeleteButton() {
  const canDelete = usePermission('products:delete')
  
  if (!canDelete) return null
  
  return <button>Delete</button>
}
```

### Check Role

```typescript
'use client'
import { useRole } from '@/lib/hooks/use-auth'

export function AdminPanel() {
  const isAdmin = useRole(['Admin'])
  
  if (!isAdmin) return null
  
  return <div>Admin Panel</div>
}
```

### Require Permission Component

```typescript
import { RequirePermission } from '@/components/auth/require-permission'

export function MyComponent() {
  return (
    <RequirePermission 
      permission="products:write"
      fallback={<div>You don't have permission</div>}
    >
      <button>Create Product</button>
    </RequirePermission>
  )
}
```

### Require Role Component

```typescript
import { RequireRole } from '@/components/auth/require-role'

export function MyComponent() {
  return (
    <RequireRole 
      roles={['Admin', 'Manager']}
      fallback={<div>Managers only</div>}
    >
      <div>Manager Dashboard</div>
    </RequireRole>
  )
}
```

## Webhook Setup

The system uses a Clerk webhook to sync user data to the local database.

### Webhook URL

```
https://your-domain.com/api/webhooks/clerk
```

### Webhook Events

- `user.created` - Creates user in local database
- `user.updated` - Updates user in local database
- `user.deleted` - Soft deletes user (sets active = false)

### Webhook Secret

Set the `CLERK_WEBHOOK_SECRET` environment variable with the secret from Clerk dashboard.

### User Metadata

When creating users in Clerk, set the following public metadata:

```json
{
  "role": "Manager",
  "branch_id": "uuid-of-branch"
}
```

## Environment Variables

```env
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxx
CLERK_SECRET_KEY=sk_test_xxxxx
CLERK_WEBHOOK_SECRET=whsec_xxxxx
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard
```

## Protected Routes

All routes are protected by default except:
- `/sign-in`
- `/sign-up`
- `/api/webhooks/*`

## Testing

See `tests/unit/auth.test.ts` for authentication and authorization tests.

## Security Considerations

1. **Never trust client-side role checks** - Always verify on the server
2. **Use middleware for route protection** - Don't rely on client-side redirects
3. **Validate webhook signatures** - Ensure webhooks are from Clerk
4. **Store sensitive data server-side** - Don't expose role permissions to client
5. **Audit all permission checks** - Log authorization failures

## Future Enhancements

- [ ] Add permission caching for better performance
- [ ] Implement fine-grained permissions (e.g., branch-level access)
- [ ] Add permission inheritance and groups
- [ ] Implement temporary permission grants
- [ ] Add audit logging for all authorization checks
