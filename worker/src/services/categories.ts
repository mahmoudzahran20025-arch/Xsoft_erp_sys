/**
 * Categories Service
 * 
 * Simple helper to validate categories
 */

import { eq } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import type { Category } from '../db/schema';

export async function get(_env: Env, id: string): Promise<Category | undefined> {
  const db = getDatabase();
  const result = await db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.id, id))
    .limit(1)
    .all();

  return result[0];
}

/**
 * Update a category
 */
export async function update(
  _env: Env,
  id: string,
  data: Partial<Omit<Category, 'id' | 'created_at' | 'updated_at'>>
): Promise<Category> {
  const db = getDatabase();
  const existing = await get(_env, id);
  if (!existing) {
    throw new Error('Category not found');
  }

  const updateData = {
    ...data,
    updated_at: new Date().toISOString(),
  };

  await db
    .update(schema.categories)
    .set(updateData)
    .where(eq(schema.categories.id, id))
    .run();

  const updated = await get(_env, id);
  if (!updated) {
    throw new Error('Failed to update category');
  }

  return updated!;
}

/**
 * List all categories
 */
export async function list(_env: Env): Promise<Category[]> {
  const db = getDatabase();
  return await db
    .select()
    .from(schema.categories)
    .orderBy(schema.categories.name)
    .all();
}

/**
 * List categories hierarchically
 */
export async function listHierarchical(_env: Env): Promise<any[]> {
  const categories = await list(_env);
  const map = new Map();
  const roots: any[] = [];

  // Initialize map
  categories.forEach(cat => {
    map.set(cat.id, { ...cat, children: [] });
  });

  // Build tree
  categories.forEach(cat => {
    if (cat.parent_id) {
      const parent = map.get(cat.parent_id);
      if (parent) {
        parent.children.push(map.get(cat.id));
      } else {
        roots.push(map.get(cat.id)); // Orphaned or parent not found/active
      }
    } else {
      roots.push(map.get(cat.id));
    }
  });

  return roots;
}

/**
 * Get category with children
 */
export async function getWithChildren(_env: Env, id: string): Promise<any | undefined> {
  const category = await get(_env, id);
  if (!category) return undefined;

  const db = getDatabase();
  const children = await db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.parent_id, id))
    .orderBy(schema.categories.name)
    .all();

  return {
    ...category,
    children
  };
}

/**
 * Create a new category
 */
export async function create(_env: Env, data: any): Promise<Category> {
  const db = getDatabase();

  const id = crypto.randomUUID();
  const newCategory = {
    id,
    name: data.name,
    parent_id: data.parent_id || null,
    active: data.active !== undefined ? data.active : true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await db.insert(schema.categories).values(newCategory).run();

  return (await get(_env, id))!;
}

/**
 * Remove (Soft delete) a category
 */
export async function remove(_env: Env, id: string): Promise<void> {
  await archive(_env, id);
}

/**
 * Archive a category (Soft delete)
 */
export async function archive(_env: Env, id: string): Promise<Category> {
  return update(_env, id, { active: false });
}

