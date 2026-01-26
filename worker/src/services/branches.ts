/**
 * Branch Service
 * 
 * Manages physical locations of the ERP.
 */

import { eq, desc } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import type { Branch, NewBranch } from '../db/schema';

/**
 * List all active/inactive branches
 */
export async function list(_env: Env) {
  const db = getDatabase();
  return await db
    .select()
    .from(schema.branches)
    .orderBy(desc(schema.branches.created_at))
    .all();
}

/**
 * Get a single branch by ID
 */
export async function get(_env: Env, id: string): Promise<Branch | undefined> {
  const db = getDatabase();
  const branches = await db
    .select()
    .from(schema.branches)
    .where(eq(schema.branches.id, id))
    .limit(1)
    .all();

  return branches[0];
}

/**
 * Create a new branch
 */
export async function create(_env: Env, data: Omit<NewBranch, 'id' | 'created_at' | 'updated_at'>): Promise<Branch> {
  const db = getDatabase();

  // Validate Code Uniqueness
  const existing = await db
    .select()
    .from(schema.branches)
    .where(eq(schema.branches.code, data.code))
    .limit(1)
    .all();

  if (existing.length > 0) {
    throw new Error('Branch code already exists');
  }

  const id = crypto.randomUUID();
  const newBranch: NewBranch = {
    id,
    ...data,
    status: data.status || 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await db.insert(schema.branches).values(newBranch).run();

  return (await get(_env, id))!;
}


/**
 * Update a branch
 */
export async function update(
  _env: Env,
  id: string,
  data: Partial<Omit<NewBranch, 'id' | 'created_at' | 'updated_at'>>
): Promise<Branch> {
  const db = getDatabase();

  const existing = await get(_env, id);
  if (!existing) {
    throw new Error('Branch not found');
  }

  // Validate Code Uniqueness if changing
  if (data.code && data.code !== existing.code) {
    const duplicate = await db
      .select()
      .from(schema.branches)
      .where(eq(schema.branches.code, data.code))
      .limit(1)
      .all();
    if (duplicate.length > 0) {
      throw new Error('Branch code already exists');
    }
  }

  const updateData = {
    ...data,
    updated_at: new Date().toISOString(),
  };

  await db
    .update(schema.branches)
    .set(updateData)
    .where(eq(schema.branches.id, id))
    .run();

  return (await get(_env, id))!;
}

/**
 * Remove (Soft Delete) a branch
 */
export async function remove(_env: Env, id: string): Promise<void> {
  return archive(_env, id);
}

/**
 * Archive a branch
 */
export async function archive(_env: Env, id: string): Promise<void> {
  const db = getDatabase();
  await db
    .update(schema.branches)
    .set({
      status: 'inactive',
      updated_at: new Date().toISOString()
    })
    .where(eq(schema.branches.id, id))
    .run();
}
