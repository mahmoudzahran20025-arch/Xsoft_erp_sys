/**
 * Category Service
 * 
 * Business logic for category operations
 * Supports hierarchical category structures
 */

import { eq, isNull } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import type { Category, NewCategory } from '../db/schema';

/**
 * Category with children (for hierarchical display)
 */
export interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
}

/**
 * List all categories
 * Returns flat list of all categories
 */
export async function list(env: Env): Promise<Category[]> {
  const db = getDatabase(env);
  const categories = await db.select().from(schema.categories).all();
  return categories;
}

/**
 * List categories in hierarchical structure
 * Returns categories organized as a tree
 */
export async function listHierarchical(env: Env): Promise<CategoryWithChildren[]> {
  const db = getDatabase(env);
  const allCategories = await db.select().from(schema.categories).all();
  
  // Build a map for quick lookup
  const categoryMap = new Map<string, CategoryWithChildren>();
  allCategories.forEach(cat => {
    categoryMap.set(cat.id, { ...cat, children: [] });
  });
  
  // Build the tree structure
  const rootCategories: CategoryWithChildren[] = [];
  
  allCategories.forEach(cat => {
    const category = categoryMap.get(cat.id)!;
    
    if (cat.parent_id) {
      // This is a child category
      const parent = categoryMap.get(cat.parent_id);
      if (parent) {
        parent.children!.push(category);
      } else {
        // Parent not found, treat as root
        rootCategories.push(category);
      }
    } else {
      // This is a root category
      rootCategories.push(category);
    }
  });
  
  return rootCategories;
}

/**
 * Get a single category by ID
 */
export async function get(env: Env, id: string): Promise<Category | null> {
  const db = getDatabase(env);
  const categories = await db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.id, id))
    .limit(1)
    .all();
  
  return categories.length > 0 ? categories[0] : null;
}

/**
 * Get category with its children
 */
export async function getWithChildren(env: Env, id: string): Promise<CategoryWithChildren | null> {
  const db = getDatabase(env);
  
  // Get the category
  const category = await get(env, id);
  if (!category) {
    return null;
  }
  
  // Get all children
  const children = await db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.parent_id, id))
    .all();
  
  return {
    ...category,
    children: children.map(child => ({ ...child, children: [] })),
  };
}

/**
 * Create a new category
 */
export async function create(env: Env, data: { name: string; parent_id?: string | null; active?: boolean }): Promise<Category> {
  const db = getDatabase(env);
  
  // If parent_id is provided, verify parent exists
  if (data.parent_id) {
    const parent = await get(env, data.parent_id);
    if (!parent) {
      throw new Error('Parent category not found');
    }
  }
  
  // Check if name already exists at the same level
  const existingQuery = data.parent_id
    ? db.select().from(schema.categories).where(eq(schema.categories.parent_id, data.parent_id))
    : db.select().from(schema.categories).where(isNull(schema.categories.parent_id));
  
  const existing = await existingQuery.all();
  const duplicate = existing.find(cat => cat.name.toLowerCase() === data.name.toLowerCase());
  
  if (duplicate) {
    throw new Error('Category name already exists at this level');
  }
  
  // Create new category
  const id = crypto.randomUUID();
  const newCategory: NewCategory = {
    id,
    name: data.name,
    parent_id: data.parent_id || null,
    active: data.active !== undefined ? data.active : true,
    created_at: new Date(),
    updated_at: new Date(),
  };
  
  await db.insert(schema.categories).values(newCategory).run();
  
  // Return the created category
  const created = await get(env, id);
  if (!created) {
    throw new Error('Failed to create category');
  }
  
  return created;
}

/**
 * Update an existing category
 */
export async function update(
  env: Env,
  id: string,
  data: { name?: string; parent_id?: string | null; active?: boolean }
): Promise<Category> {
  const db = getDatabase(env);
  
  // Check if category exists
  const existing = await get(env, id);
  if (!existing) {
    throw new Error('Category not found');
  }
  
  // If updating parent_id, verify parent exists and prevent circular references
  if (data.parent_id !== undefined) {
    if (data.parent_id) {
      // Check if parent exists
      const parent = await get(env, data.parent_id);
      if (!parent) {
        throw new Error('Parent category not found');
      }
      
      // Prevent setting self as parent
      if (data.parent_id === id) {
        throw new Error('Category cannot be its own parent');
      }
      
      // Prevent circular references (check if new parent is a descendant)
      const isDescendant = await checkIsDescendant(env, id, data.parent_id);
      if (isDescendant) {
        throw new Error('Cannot set a descendant as parent (circular reference)');
      }
    }
  }
  
  // If updating name, check for duplicates at the same level
  if (data.name && data.name !== existing.name) {
    const parentId = data.parent_id !== undefined ? data.parent_id : existing.parent_id;
    
    const existingQuery = parentId
      ? db.select().from(schema.categories).where(eq(schema.categories.parent_id, parentId))
      : db.select().from(schema.categories).where(isNull(schema.categories.parent_id));
    
    const siblings = await existingQuery.all();
    const duplicate = siblings.find(
      cat => cat.id !== id && cat.name.toLowerCase() === data.name!.toLowerCase()
    );
    
    if (duplicate) {
      throw new Error('Category name already exists at this level');
    }
  }
  
  // Update category
  const updateData: any = {
    ...data,
    updated_at: new Date(),
  };
  
  await db
    .update(schema.categories)
    .set(updateData)
    .where(eq(schema.categories.id, id))
    .run();
  
  // Return updated category
  const updated = await get(env, id);
  if (!updated) {
    throw new Error('Failed to update category');
  }
  
  return updated;
}

/**
 * Delete a category
 * Prevents deletion if category has children or products
 */
export async function deleteCategory(env: Env, id: string): Promise<void> {
  const db = getDatabase(env);
  
  // Check if category exists
  const existing = await get(env, id);
  if (!existing) {
    throw new Error('Category not found');
  }
  
  // Check if category has children
  const children = await db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.parent_id, id))
    .limit(1)
    .all();
  
  if (children.length > 0) {
    throw new Error('Cannot delete category with children');
  }
  
  // Check if category has products
  const products = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.category_id, id))
    .limit(1)
    .all();
  
  if (products.length > 0) {
    throw new Error('Cannot delete category with products');
  }
  
  // Delete category
  await db
    .delete(schema.categories)
    .where(eq(schema.categories.id, id))
    .run();
}

/**
 * Helper function to check if a category is a descendant of another
 * Used to prevent circular references
 */
async function checkIsDescendant(env: Env, ancestorId: string, potentialDescendantId: string): Promise<boolean> {
  let currentId: string | null = potentialDescendantId;
  const visited = new Set<string>();
  
  while (currentId) {
    // Prevent infinite loops
    if (visited.has(currentId)) {
      return false;
    }
    visited.add(currentId);
    
    // If we found the ancestor, it's a descendant
    if (currentId === ancestorId) {
      return true;
    }
    
    // Get parent
    const category = await get(env, currentId);
    if (!category) {
      return false;
    }
    
    currentId = category.parent_id;
  }
  
  return false;
}
