/**
 * Database Seed Script
 * 
 * This script populates the database with initial development data.
 * Run this script after applying migrations to set up a working development environment.
 * 
 * Usage:
 * 1. Ensure migrations are applied
 * 2. Run: tsx db/seed.ts (or integrate with your deployment process)
 */

import {
  branches,
  categories,
  products,
  systemSettings,
  type NewBranch,
  type NewCategory,
  type NewProduct,
  type NewSystemSetting,
} from './schema'

/**
 * Seed data for branches
 */
const seedBranches: NewBranch[] = [
  {
    id: crypto.randomUUID(),
    code: 'BR001',
    name: 'Main Branch',
    status: 'active',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: crypto.randomUUID(),
    code: 'BR002',
    name: 'Downtown Branch',
    status: 'active',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: crypto.randomUUID(),
    code: 'BR003',
    name: 'Airport Branch',
    status: 'active',
    created_at: new Date(),
    updated_at: new Date(),
  },
]

/**
 * Seed data for categories
 */
const seedCategories: NewCategory[] = [
  {
    id: crypto.randomUUID(),
    name: 'Beverages',
    parent_id: null,
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: crypto.randomUUID(),
    name: 'Food',
    parent_id: null,
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: crypto.randomUUID(),
    name: 'Supplies',
    parent_id: null,
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
]

/**
 * Seed data for products
 * Note: This requires category IDs from seedCategories
 */
function createSeedProducts(categoryIds: string[]): NewProduct[] {
  return [
    {
      id: crypto.randomUUID(),
      code: 'PRD001',
      name: 'Coffee - Espresso',
      category_id: categoryIds[0], // Beverages
      product_type: 'physical',
      unit: 'cup',
      cost_price: 5.0,
      selling_price: 15.0,
      reorder_point: 50,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: crypto.randomUUID(),
      code: 'PRD002',
      name: 'Cappuccino',
      category_id: categoryIds[0], // Beverages
      product_type: 'physical',
      unit: 'cup',
      cost_price: 6.0,
      selling_price: 18.0,
      reorder_point: 50,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: crypto.randomUUID(),
      code: 'PRD003',
      name: 'Burger - Classic',
      category_id: categoryIds[1], // Food
      product_type: 'physical',
      unit: 'piece',
      cost_price: 15.0,
      selling_price: 35.0,
      reorder_point: 30,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: crypto.randomUUID(),
      code: 'PRD004',
      name: 'French Fries',
      category_id: categoryIds[1], // Food
      product_type: 'physical',
      unit: 'portion',
      cost_price: 5.0,
      selling_price: 12.0,
      reorder_point: 40,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: crypto.randomUUID(),
      code: 'PRD005',
      name: 'Napkins',
      category_id: categoryIds[2], // Supplies
      product_type: 'physical',
      unit: 'pack',
      cost_price: 2.0,
      selling_price: 0, // Not sold directly
      reorder_point: 100,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]
}

/**
 * Seed data for system settings
 */
const seedSystemSettings: NewSystemSetting[] = [
  {
    id: crypto.randomUUID(),
    setting_key: 'variance_threshold_warning',
    setting_value: '2',
    setting_type: 'number',
    updated_at: new Date(),
  },
  {
    id: crypto.randomUUID(),
    setting_key: 'variance_threshold_critical',
    setting_value: '5',
    setting_type: 'number',
    updated_at: new Date(),
  },
  {
    id: crypto.randomUUID(),
    setting_key: 'shift_variance_tolerance',
    setting_value: '10',
    setting_type: 'number',
    updated_at: new Date(),
  },
  {
    id: crypto.randomUUID(),
    setting_key: 'low_stock_notification_enabled',
    setting_value: 'true',
    setting_type: 'boolean',
    updated_at: new Date(),
  },
  {
    id: crypto.randomUUID(),
    setting_key: 'auto_approve_small_variances',
    setting_value: 'false',
    setting_type: 'boolean',
    updated_at: new Date(),
  },
]

/**
 * Main seed function
 * Note: This is a template. In production, you'll need to:
 * 1. Get a D1 database instance from your Cloudflare environment
 * 2. Call this function with the database instance
 */
export async function seed(db: any) {
  console.log('🌱 Starting database seed...')

  try {
    // Seed branches
    console.log('📍 Seeding branches...')
    await db.insert(branches).values(seedBranches)
    console.log(`✅ Seeded ${seedBranches.length} branches`)

    // Seed categories
    console.log('📂 Seeding categories...')
    const insertedCategories = await db
      .insert(categories)
      .values(seedCategories)
      .returning()
    const categoryIds = insertedCategories.map((c: any) => c.id)
    console.log(`✅ Seeded ${seedCategories.length} categories`)

    // Seed products
    console.log('📦 Seeding products...')
    const seedProducts = createSeedProducts(categoryIds)
    await db.insert(products).values(seedProducts)
    console.log(`✅ Seeded ${seedProducts.length} products`)

    // Seed system settings
    console.log('⚙️  Seeding system settings...')
    await db.insert(systemSettings).values(seedSystemSettings)
    console.log(`✅ Seeded ${seedSystemSettings.length} system settings`)

    console.log('🎉 Database seed completed successfully!')
  } catch (error) {
    console.error('❌ Error seeding database:', error)
    throw error
  }
}

/**
 * Note about users:
 * Users are synced from Clerk authentication service via webhook.
 * Do not seed users manually - they will be created automatically
 * when users register through Clerk.
 */

// Export seed data for testing purposes
export { seedBranches, seedCategories, seedSystemSettings, createSeedProducts }
