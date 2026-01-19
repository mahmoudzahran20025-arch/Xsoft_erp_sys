/**
 * Branch Service
 * 
 * Business logic for branch operations
 */

import { eq } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import type { Branch, NewBranch } from '../db/schema';

/**
 * List all branches
 */
export async function list(env: Env): Promise<Branch[]> {
  const db = getDatabase(env);
  const branches = await db.select().from(schema.branches).all();
  return branches;
}

/**
 * Get a single branch by ID
 */
export async function get(env: Env, id: string): Promise<Branch | null> {
  const db = getDatabase(env);
  const branches = await db
    .select()
    .from(schema.branches)
    .where(eq(schema.branches.id, id))
    .limit(1)
    .all();
  
  return branches.length > 0 ? branches[0] : null;
}

/**
 * Create a new branch
 */
export async function create(env: Env, data: Omit<NewBranch, 'id' | 'created_at' | 'updated_at'>): Promise<Branch> {
  const db = getDatabase(env);
  
  // Check if code already exists
  const existing = await db
    .select()
    .from(schema.branches)
    .where(eq(schema.branches.code, data.code))
    .limit(1)
    .all();
  
  if (existing.length > 0) {
    throw new Error('Branch code already exists');
  }
  
  // Create new branch
  const id = crypto.randomUUID();
  const newBranch: NewBranch = {
    id,
    code: data.code,
    name: data.name,
    status: data.status || 'active',
    created_at: new Date(),
    updated_at: new Date(),
  };
  
  await db.insert(schema.branches).values(newBranch).run();
  
  // Return the created branch
  const created = await get(env, id);
  if (!created) {
    throw new Error('Failed to create branch');
  }
  
  return created;
}

/**
 * Update an existing branch
 */
export async function update(
  env: Env,
  id: string,
  data: Partial<Omit<NewBranch, 'id' | 'created_at' | 'updated_at'>>
): Promise<Branch> {
  const db = getDatabase(env);
  
  // Check if branch exists
  const existing = await get(env, id);
  if (!existing) {
    throw new Error('Branch not found');
  }
  
  // If updating code, check for duplicates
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
  
  // Update branch
  const updateData: Partial<typeof schema.branches.$inferInsert> = {
    ...data,
    updated_at: new Date(),
  };
  
  await db
    .update(schema.branches)
    .set(updateData)
    .where(eq(schema.branches.id, id))
    .run();
  
  // Return updated branch
  const updated = await get(env, id);
  if (!updated) {
    throw new Error('Failed to update branch');
  }
  
  return updated;
}

/**
 * Delete a branch
 */
export async function deleteBranch(env: Env, id: string): Promise<void> {
  const db = getDatabase(env);
  
  // Check if branch exists
  const existing = await get(env, id);
  if (!existing) {
    throw new Error('Branch not found');
  }
  
  // Delete branch
  await db
    .delete(schema.branches)
    .where(eq(schema.branches.id, id))
    .run();
}
