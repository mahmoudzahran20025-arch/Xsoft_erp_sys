/**
 * User Service
 * 
 * Manages identity and synchronization with Clerk.
 */

import { eq, desc } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import type { User, NewUser } from '../db/schema';
import { isValidRole } from '../../../lib/auth-constants';

/**
 * Get a single user by ID
 */
export async function get(_env: Env, id: string): Promise<User | undefined> {
    const db = getDatabase();
    const result = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, id))
        .limit(1)
        .all();

    return result[0];
}

/**
 * Synchronize a user from Clerk data.
 * Uses an atomic Upsert (Insert or Update on conflict of clerk_id).
 */
export async function syncUser(_env: Env, data: {
    clerk_id: string;
    email: string;
    full_name: string;
    role?: string;
    branch_id?: string;
}): Promise<User> {
    const db = getDatabase();

    // 1. Validate Role (CLI Constraint #2)
    const finalRole = data.role && isValidRole(data.role) ? data.role : 'Staff';
    if (data.role && !isValidRole(data.role)) {
        console.warn(`[SyncUser] Invalid role received: ${data.role}. Defaulting to Staff.`);
    }

    // 2. Perform Atomic Upsert (CLI Strategy #1)
    // We use randomUUID for new IDs, but clerk_id is the unique target.
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.insert(schema.users)
        .values({
            id,
            clerk_id: data.clerk_id,
            email: data.email,
            full_name: data.full_name,
            role: finalRole as any,
            branch_id: data.branch_id || null,
            active: true,
            created_at: now,
            updated_at: now,
        })
        .onConflictDoUpdate({
            target: schema.users.clerk_id,
            set: {
                email: data.email,
                full_name: data.full_name,
                role: finalRole as any,
                updated_at: now,
            }
        })
        .run();

    // Return the synced user
    const synced = await db.select().from(schema.users).where(eq(schema.users.clerk_id, data.clerk_id)).limit(1).all();
    return synced[0]!;
}

/**
 * List users by branch
 */
export async function listByBranch(_env: Env, branchId: string) {
    const db = getDatabase();
    return await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.branch_id, branchId))
        .orderBy(desc(schema.users.created_at))
        .all();
}
