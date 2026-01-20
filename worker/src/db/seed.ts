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
  users,
  categories,
  products,
  inventoryMovements,
  systemSettings,
  templates,
  templateLines,
  type NewBranch,
  type NewUser,
  type NewCategory,
  type NewProduct,
  type NewInventoryMovement,
  type NewSystemSetting,
  type NewTemplate,
  type NewTemplateLine,
} from './schema'

/**
 * Seed data for branches
 */
const seedBranches: NewBranch[] = [
  {
    id: 'branch_zamalek',
    code: 'ZAM',
    name: 'زمالك',
    status: 'active',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'branch_downtown',
    code: 'DTN',
    name: 'وسط البلد',
    status: 'active',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'branch_nasr_city',
    code: 'NSR',
    name: 'مدينة نصر',
    status: 'active',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'branch_main_warehouse',
    code: 'WH',
    name: 'المخزن الرئيسي',
    status: 'active',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'branch_factory',
    code: 'FAC',
    name: 'المصنع',
    status: 'active',
    created_at: new Date(),
    updated_at: new Date(),
  },
]

const seedUsers: NewUser[] = [
  {
    id: 'user_admin',
    clerk_id: 'clerk_demo_admin',
    email: 'admin@softcream.local',
    full_name: 'Admin',
    role: 'Admin',
    branch_id: 'branch_main_warehouse',
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'user_cashier',
    clerk_id: 'clerk_demo_cashier',
    email: 'cashier@softcream.local',
    full_name: 'Cashier',
    role: 'Cashier',
    branch_id: 'branch_zamalek',
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
]

/**
 * Seed data for categories
 */
const seedCategories: NewCategory[] = [
  {
    id: 'cat_canned',
    name: 'المعلبات',
    parent_id: null,
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'cat_icecream',
    name: 'الايس كريم',
    parent_id: null,
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'cat_resources',
    name: 'الموارد',
    parent_id: null,
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'cat_canned_sauces',
    name: 'صلصات (معلبات)',
    parent_id: 'cat_canned',
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'cat_canned_toppings',
    name: 'إضافات (معلبات)',
    parent_id: 'cat_canned',
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'cat_icecream_flavors',
    name: 'نكهات ايس كريم',
    parent_id: 'cat_icecream',
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'cat_res_fruits',
    name: 'فواكه',
    parent_id: 'cat_resources',
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'cat_res_dairy',
    name: 'ألبان',
    parent_id: 'cat_resources',
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'cat_res_nuts',
    name: 'مكسرات',
    parent_id: 'cat_resources',
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 'cat_res_consumables',
    name: 'مستلزمات',
    parent_id: 'cat_resources',
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  },
]

/**
 * Seed data for products
 * Note: This requires category IDs from seedCategories
 */
function createSeedProducts(): NewProduct[] {
  return [
    {
      id: 'prod_ic_vanilla',
      code: 'IC001',
      name: 'ايس كريم فانيليا',
      category_id: 'cat_icecream_flavors',
      product_type: 'physical',
      unit: 'kg',
      cost_price: 80.0,
      selling_price: 120.0,
      reorder_point: 5,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: 'prod_ic_chocolate',
      code: 'IC002',
      name: 'ايس كريم شيكولاتة',
      category_id: 'cat_icecream_flavors',
      product_type: 'physical',
      unit: 'kg',
      cost_price: 80.0,
      selling_price: 120.0,
      reorder_point: 3,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: 'prod_ic_strawberry',
      code: 'IC003',
      name: 'ايس كريم فراولة',
      category_id: 'cat_icecream_flavors',
      product_type: 'physical',
      unit: 'kg',
      cost_price: 85.0,
      selling_price: 125.0,
      reorder_point: 4,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: 'prod_sauce_caramel',
      code: 'C001',
      name: 'صلص كراميل',
      category_id: 'cat_canned_sauces',
      product_type: 'physical',
      unit: 'gallon',
      cost_price: 350.0,
      selling_price: 0,
      reorder_point: 1,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: 'prod_mango_pieces',
      code: 'R001',
      name: 'مانجا قطع (فريش)',
      category_id: 'cat_res_fruits',
      product_type: 'physical',
      unit: 'kg',
      cost_price: 35.0,
      selling_price: 0,
      reorder_point: 5,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: 'prod_milk',
      code: 'R009',
      name: 'لبن',
      category_id: 'cat_res_dairy',
      product_type: 'physical',
      unit: 'liter',
      cost_price: 12.0,
      selling_price: 0,
      reorder_point: 5,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: 'prod_almonds',
      code: 'R007',
      name: 'مكسرات لوز',
      category_id: 'cat_res_nuts',
      product_type: 'physical',
      unit: 'kg',
      cost_price: 150.0,
      selling_price: 0,
      reorder_point: 1,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: 'prod_issues',
      code: 'S001',
      name: 'مناديل سحب',
      category_id: 'cat_res_consumables',
      product_type: 'physical',
      unit: 'bag',
      cost_price: 45.0,
      selling_price: 0,
      reorder_point: 5,
      tracking_method: 'perpetual',
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]
}

const seedTemplates: NewTemplate[] = [
  {
    id: 'tpl_purchase_default',
    name: 'طلب يومي - افتراضي',
    type: 'purchase_order',
    scope: 'global',
    branch_id: null,
    version: 1,
    active: true,
    created_by: 'user_admin',
    created_at: new Date(),
  },
  {
    id: 'tpl_branch_setup_default',
    name: 'تهيئة فرع - افتراضي',
    type: 'branch_setup',
    scope: 'global',
    branch_id: null,
    version: 1,
    active: true,
    created_by: 'user_admin',
    created_at: new Date(),
  },
]

const seedTemplateLines: NewTemplateLine[] = [
  {
    id: 'tpl_line_1',
    template_id: 'tpl_purchase_default',
    line_type: 'category',
    category_id: 'cat_icecream_flavors',
    product_id: null,
    default_qty: 5,
    sort_order: 10,
    validation_rules: JSON.stringify({ min: 0 }),
    created_at: new Date(),
  },
  {
    id: 'tpl_line_2',
    template_id: 'tpl_purchase_default',
    line_type: 'category',
    category_id: 'cat_canned_sauces',
    product_id: null,
    default_qty: 1,
    sort_order: 20,
    validation_rules: JSON.stringify({ min: 0 }),
    created_at: new Date(),
  },
  {
    id: 'tpl_line_3',
    template_id: 'tpl_purchase_default',
    line_type: 'category',
    category_id: 'cat_res_fruits',
    product_id: null,
    default_qty: 3,
    sort_order: 30,
    validation_rules: JSON.stringify({ min: 0 }),
    created_at: new Date(),
  },
  {
    id: 'tpl_line_4',
    template_id: 'tpl_branch_setup_default',
    line_type: 'category',
    category_id: 'cat_res_consumables',
    product_id: null,
    default_qty: 10,
    sort_order: 10,
    validation_rules: JSON.stringify({ min: 0 }),
    created_at: new Date(),
  },
]

const seedOpeningBalances: NewInventoryMovement[] = [
  {
    id: 'mv_open_zam_ic_vanilla',
    product_id: 'prod_ic_vanilla',
    branch_id: 'branch_zamalek',
    movement_type: 'opening_balance',
    quantity: 12,
    reference_type: null,
    reference_id: null,
    created_by: 'user_admin',
    notes: 'Opening balance',
    created_at: new Date(),
  },
  {
    id: 'mv_open_zam_ic_choc',
    product_id: 'prod_ic_chocolate',
    branch_id: 'branch_zamalek',
    movement_type: 'opening_balance',
    quantity: 8,
    reference_type: null,
    reference_id: null,
    created_by: 'user_admin',
    notes: 'Opening balance',
    created_at: new Date(),
  },
  {
    id: 'mv_open_dtn_ic_vanilla',
    product_id: 'prod_ic_vanilla',
    branch_id: 'branch_downtown',
    movement_type: 'opening_balance',
    quantity: 10,
    reference_type: null,
    reference_id: null,
    created_by: 'user_admin',
    notes: 'Opening balance',
    created_at: new Date(),
  },
  {
    id: 'mv_open_wh_sauce_caramel',
    product_id: 'prod_sauce_caramel',
    branch_id: 'branch_main_warehouse',
    movement_type: 'opening_balance',
    quantity: 5,
    reference_type: null,
    reference_id: null,
    created_by: 'user_admin',
    notes: 'Opening balance',
    created_at: new Date(),
  },
  {
    id: 'mv_open_nsr_mango',
    product_id: 'prod_mango_pieces',
    branch_id: 'branch_nasr_city',
    movement_type: 'opening_balance',
    quantity: 20,
    reference_type: null,
    reference_id: null,
    created_by: 'user_admin',
    notes: 'Opening balance',
    created_at: new Date(),
  },
]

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

    console.log('👤 Seeding users...')
    await db.insert(users).values(seedUsers)
    console.log(`✅ Seeded ${seedUsers.length} users`)

    // Seed categories
    console.log('📂 Seeding categories...')
    await db.insert(categories).values(seedCategories)
    console.log(`✅ Seeded ${seedCategories.length} categories`)

    // Seed products
    console.log('📦 Seeding products...')
    const seedProducts = createSeedProducts()
    await db.insert(products).values(seedProducts)
    console.log(`✅ Seeded ${seedProducts.length} products`)

    console.log('📄 Seeding templates...')
    await db.insert(templates).values(seedTemplates)
    console.log(`✅ Seeded ${seedTemplates.length} templates`)

    console.log('🧾 Seeding template lines...')
    await db.insert(templateLines).values(seedTemplateLines)
    console.log(`✅ Seeded ${seedTemplateLines.length} template lines`)

    console.log('📦 Seeding opening balances...')
    await db.insert(inventoryMovements).values(seedOpeningBalances)
    console.log(`✅ Seeded ${seedOpeningBalances.length} opening balance movements`)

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
export { seedBranches, seedUsers, seedCategories, seedSystemSettings, createSeedProducts, seedTemplates, seedTemplateLines, seedOpeningBalances }
