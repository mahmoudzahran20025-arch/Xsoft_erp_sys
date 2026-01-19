import { Webhook } from 'svix'
import { headers } from 'next/headers'
import { WebhookEvent } from '@clerk/nextjs/server'
import { eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { users } from '@/db/schema'

/**
 * Webhook handler for Clerk user events
 * Syncs user data from Clerk to local database
 * Requirements: 1.2
 */
export async function POST(req: Request) {
  // Get the Svix headers for verification
  const headerPayload = await headers()
  const svix_id = headerPayload.get('svix-id')
  const svix_timestamp = headerPayload.get('svix-timestamp')
  const svix_signature = headerPayload.get('svix-signature')

  // If there are no headers, error out
  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Error: Missing svix headers', {
      status: 400,
    })
  }

  // Get the body
  const payload = await req.json()
  const body = JSON.stringify(payload)

  // Create a new Svix instance with your webhook secret
  const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET || '')

  let evt: WebhookEvent

  // Verify the webhook
  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as WebhookEvent
  } catch (err) {
    console.error('Error verifying webhook:', err)
    return new Response('Error: Verification failed', {
      status: 400,
    })
  }

  // Get the D1 database binding from the request context
  // @ts-expect-error - D1 binding is available in Cloudflare Workers context
  const db = getDb(req.env?.DB)

  // Handle the webhook event
  const eventType = evt.type

  if (eventType === 'user.created') {
    const { id, email_addresses, first_name, last_name, public_metadata } = evt.data

    // Extract user information
    const email = email_addresses[0]?.email_address
    const fullName = `${first_name || ''} ${last_name || ''}`.trim() || email || 'User'
    
    // Get role from public metadata, default to 'Staff'
    const role = (public_metadata?.role as 'Admin' | 'Manager' | 'Cashier' | 'Staff') || 'Staff'
    const branchId = public_metadata?.branch_id as string | undefined

    try {
      // Insert user into database
      await db.insert(users).values({
        clerk_id: id,
        email: email || '',
        full_name: fullName,
        role: role,
        branch_id: branchId,
        active: true,
      })

      // eslint-disable-next-line no-console
      console.log('User synced to database:', id)
    } catch (error) {
      console.error('Error syncing user to database:', error)
      return new Response('Error: Failed to sync user', {
        status: 500,
      })
    }
  }

  if (eventType === 'user.updated') {
    const { id, email_addresses, first_name, last_name, public_metadata } = evt.data

    const email = email_addresses[0]?.email_address
    const fullName = `${first_name || ''} ${last_name || ''}`.trim() || email || 'User'
    const role = (public_metadata?.role as 'Admin' | 'Manager' | 'Cashier' | 'Staff') || 'Staff'
    const branchId = public_metadata?.branch_id as string | undefined

    try {
      // Update user in database
      await db
        .update(users)
        .set({
          email: email || '',
          full_name: fullName,
          role: role,
          branch_id: branchId,
          updated_at: new Date(),
        })
        .where(eq(users.clerk_id, id))

      // eslint-disable-next-line no-console
      console.log('User updated in database:', id)
    } catch (error) {
      console.error('Error updating user in database:', error)
      return new Response('Error: Failed to update user', {
        status: 500,
      })
    }
  }

  if (eventType === 'user.deleted') {
    const { id } = evt.data

    try {
      // Soft delete: set active to false
      await db
        .update(users)
        .set({
          active: false,
          updated_at: new Date(),
        })
        .where(eq(users.clerk_id, id!))

      // eslint-disable-next-line no-console
      console.log('User deactivated in database:', id)
    } catch (error) {
      console.error('Error deactivating user in database:', error)
      return new Response('Error: Failed to deactivate user', {
        status: 500,
      })
    }
  }

  return new Response('Webhook processed successfully', { status: 200 })
}
