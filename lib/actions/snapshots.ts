'use server'

import { db } from '@/lib/db'
import {
  inventoryDailySnapshots,
  products,
  branches,
  users,
  notifications,
} from '@/db/schema'
import { eq, and, desc, gte, lte } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { calculateSnapshotVariance } from '@/lib/utils/snapshot-calculations'
import { getCurrentInventoryBalance } from './inventory'
import { createAuditLog } from './audit'

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

/**
 * Schema for creating a daily inventory snapshot
 * Requirements: 5.2, 5.4
 */
const createSnapshotSchema = z.object({
  snapshot_date: z.date(),
  product_id: z.string().uuid('Invalid product ID'),
  branch_id: z.string().uuid('Invalid branch ID'),
  morning_count: z.number().min(0, 'Morning count must be non-negative'),
  evening_count: z.number().min(0, 'Evening count must be non-negative'),
  shift_handover: z.number().default(0),
  sales_reported: z.number().default(0),
  notes: z.string().optional(),
  created_by: z.string().uuid('Invalid user ID'),
})

type CreateSnapshotInput = z.infer<typeof createSnapshotSchema>

/**
 * Schema for updating a daily inventory snapshot
 * Requirements: 5.7, 5.8
 */
const updateSnapshotSchema = z.object({
  id: z.string().uuid('Invalid snapshot ID'),
  morning_count: z.number().min(0, 'Morning count must be non-negative').optional(),
  evening_count: z.number().min(0, 'Evening count must be non-negative').optional(),
  shift_handover: z.number().optional(),
  sales_reported: z.number().optional(),
  notes: z.string().optional(),
})

type UpdateSnapshotInput = z.infer<typeof updateSnapshotSchema>


// ============================================================================
// SNAPSHOT CRUD FUNCTIONS
// ============================================================================

/**
 * Create a new daily inventory snapshot
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.6
 * 
 * @param input - The snapshot data
 * @returns The created snapshot or error
 */
export async function createSnapshot(input: CreateSnapshotInput) {
  try {
    // Validate input
    const validatedInput = createSnapshotSchema.parse(input)

    // Verify product exists
    const product = await db
      .select()
      .from(products)
      .where(eq(products.id, validatedInput.product_id))
      .limit(1)

    if (!product.length) {
      return {
        success: false,
        error: 'Product not found',
      }
    }

    // Verify branch exists
    const branch = await db
      .select()
      .from(branches)
      .where(eq(branches.id, validatedInput.branch_id))
      .limit(1)

    if (!branch.length) {
      return {
        success: false,
        error: 'Branch not found',
      }
    }

    // Verify user exists
    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, validatedInput.created_by))
      .limit(1)

    if (!user.length) {
      return {
        success: false,
        error: 'User not found',
      }
    }

    // Check for existing snapshot on the same date
    const existing = await db
      .select()
      .from(inventoryDailySnapshots)
      .where(
        and(
          eq(inventoryDailySnapshots.snapshot_date, validatedInput.snapshot_date),
          eq(inventoryDailySnapshots.product_id, validatedInput.product_id),
          eq(inventoryDailySnapshots.branch_id, validatedInput.branch_id)
        )
      )
      .limit(1)

    if (existing.length > 0) {
      return {
        success: false,
        error: 'Snapshot already exists for this product, branch, and date',
      }
    }

    // Calculate variance metrics
    const calculations = calculateSnapshotVariance({
      morning_count: validatedInput.morning_count,
      evening_count: validatedInput.evening_count,
      sales_reported: validatedInput.sales_reported,
      shift_handover: validatedInput.shift_handover,
    })

    // Validate notes requirement (Requirement 5.4)
    if (Math.abs(calculations.variance) > 2 && !validatedInput.notes) {
      return {
        success: false,
        error: 'Notes are required when variance exceeds 2 units',
      }
    }

    // Create the snapshot (Requirement 5.6: status defaults to 'draft')
    const [snapshot] = await db
      .insert(inventoryDailySnapshots)
      .values({
        snapshot_date: validatedInput.snapshot_date,
        product_id: validatedInput.product_id,
        branch_id: validatedInput.branch_id,
        morning_count: validatedInput.morning_count,
        evening_count: validatedInput.evening_count,
        shift_handover: validatedInput.shift_handover,
        sales_reported: validatedInput.sales_reported,
        expected_closing: calculations.expected_closing,
        variance: calculations.variance,
        variance_percentage: calculations.variance_percentage,
        notes: validatedInput.notes || null,
        status: 'draft',
        created_by: validatedInput.created_by,
      })
      .returning()

    // Check if variance exceeds thresholds and create notifications (Requirements 5.11, 5.12, 11.5)
    if (Math.abs(calculations.variance_percentage) > 2) {
      // Find branch managers to notify
      const managers = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.branch_id, validatedInput.branch_id),
            eq(users.role, 'Manager')
          )
        )

      const severity =
        Math.abs(calculations.variance_percentage) > 5 ? 'critical' : 'warning'
      const title =
        severity === 'critical'
          ? 'Critical Variance Alert'
          : 'Variance Warning'

      for (const manager of managers) {
        await db.insert(notifications).values({
          user_id: manager.id,
          notification_type: 'variance_alert',
          title,
          message: `Inventory variance of ${calculations.variance_percentage.toFixed(2)}% detected for ${product[0].name} at ${branch[0].name}. Variance: ${calculations.variance} units.`,
          related_entity_type: 'snapshot',
          related_entity_id: snapshot.id,
        })
      }
    }

    revalidatePath('/dashboard/inventory/snapshots')

    return {
      success: true,
      data: snapshot,
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.errors[0].message,
      }
    }

    console.error('Error creating snapshot:', error)
    return {
      success: false,
      error: 'Failed to create snapshot',
    }
  }
}

/**
 * Update a daily inventory snapshot
 * Requirements: 5.7, 5.8
 * 
 * @param input - The snapshot update data
 * @returns The updated snapshot or error
 */
export async function updateSnapshot(input: UpdateSnapshotInput) {
  try {
    // Validate input
    const validatedInput = updateSnapshotSchema.parse(input)

    // Get existing snapshot
    const existing = await db
      .select()
      .from(inventoryDailySnapshots)
      .where(eq(inventoryDailySnapshots.id, validatedInput.id))
      .limit(1)

    if (!existing.length) {
      return {
        success: false,
        error: 'Snapshot not found',
      }
    }

    const snapshot = existing[0]

    // Check if snapshot is approved or locked (Requirement 5.7, 5.8)
    if (snapshot.status === 'approved' || snapshot.status === 'locked') {
      return {
        success: false,
        error: `Cannot edit snapshot with status '${snapshot.status}'`,
      }
    }

    // Prepare update data
    const updateData: any = {}

    if (validatedInput.morning_count !== undefined) {
      updateData.morning_count = validatedInput.morning_count
    }
    if (validatedInput.evening_count !== undefined) {
      updateData.evening_count = validatedInput.evening_count
    }
    if (validatedInput.shift_handover !== undefined) {
      updateData.shift_handover = validatedInput.shift_handover
    }
    if (validatedInput.sales_reported !== undefined) {
      updateData.sales_reported = validatedInput.sales_reported
    }
    if (validatedInput.notes !== undefined) {
      updateData.notes = validatedInput.notes
    }

    // Recalculate variance if any count fields changed
    if (
      validatedInput.morning_count !== undefined ||
      validatedInput.evening_count !== undefined ||
      validatedInput.shift_handover !== undefined ||
      validatedInput.sales_reported !== undefined
    ) {
      const calculations = calculateSnapshotVariance({
        morning_count: validatedInput.morning_count ?? snapshot.morning_count,
        evening_count: validatedInput.evening_count ?? snapshot.evening_count,
        sales_reported: validatedInput.sales_reported ?? snapshot.sales_reported,
        shift_handover: validatedInput.shift_handover ?? snapshot.shift_handover,
      })

      updateData.expected_closing = calculations.expected_closing
      updateData.variance = calculations.variance
      updateData.variance_percentage = calculations.variance_percentage

      // Validate notes requirement (Requirement 5.4)
      const finalNotes = validatedInput.notes ?? snapshot.notes
      if (Math.abs(calculations.variance) > 2 && !finalNotes) {
        return {
          success: false,
          error: 'Notes are required when variance exceeds 2 units',
        }
      }
    }

    // Update the snapshot
    const [updated] = await db
      .update(inventoryDailySnapshots)
      .set(updateData)
      .where(eq(inventoryDailySnapshots.id, validatedInput.id))
      .returning()

    revalidatePath('/dashboard/inventory/snapshots')

    return {
      success: true,
      data: updated,
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.errors[0].message,
      }
    }

    console.error('Error updating snapshot:', error)
    return {
      success: false,
      error: 'Failed to update snapshot',
    }
  }
}

/**
 * Get a single snapshot by ID
 * 
 * @param id - The snapshot ID
 * @returns The snapshot or error
 */
export async function getSnapshotById(id: string) {
  try {
    const snapshot = await db
      .select({
        id: inventoryDailySnapshots.id,
        snapshot_date: inventoryDailySnapshots.snapshot_date,
        product_id: inventoryDailySnapshots.product_id,
        product_name: products.name,
        product_code: products.code,
        branch_id: inventoryDailySnapshots.branch_id,
        branch_name: branches.name,
        morning_count: inventoryDailySnapshots.morning_count,
        shift_handover: inventoryDailySnapshots.shift_handover,
        evening_count: inventoryDailySnapshots.evening_count,
        sales_reported: inventoryDailySnapshots.sales_reported,
        expected_closing: inventoryDailySnapshots.expected_closing,
        variance: inventoryDailySnapshots.variance,
        variance_percentage: inventoryDailySnapshots.variance_percentage,
        notes: inventoryDailySnapshots.notes,
        status: inventoryDailySnapshots.status,
        created_by: inventoryDailySnapshots.created_by,
        creator_name: users.full_name,
        approved_by: inventoryDailySnapshots.approved_by,
        approved_at: inventoryDailySnapshots.approved_at,
        created_at: inventoryDailySnapshots.created_at,
        updated_at: inventoryDailySnapshots.updated_at,
      })
      .from(inventoryDailySnapshots)
      .leftJoin(products, eq(inventoryDailySnapshots.product_id, products.id))
      .leftJoin(branches, eq(inventoryDailySnapshots.branch_id, branches.id))
      .leftJoin(users, eq(inventoryDailySnapshots.created_by, users.id))
      .where(eq(inventoryDailySnapshots.id, id))
      .limit(1)

    if (!snapshot.length) {
      return {
        success: false,
        error: 'Snapshot not found',
      }
    }

    return {
      success: true,
      data: snapshot[0],
    }
  } catch (error) {
    console.error('Error getting snapshot:', error)
    return {
      success: false,
      error: 'Failed to get snapshot',
    }
  }
}

/**
 * Get snapshots for a branch and date range
 * 
 * @param branch_id - The branch ID
 * @param start_date - Start date (optional)
 * @param end_date - End date (optional)
 * @returns List of snapshots
 */
export async function getSnapshots(
  branch_id: string,
  start_date?: Date,
  end_date?: Date
) {
  try {
    const conditions = [eq(inventoryDailySnapshots.branch_id, branch_id)]

    if (start_date) {
      conditions.push(gte(inventoryDailySnapshots.snapshot_date, start_date))
    }

    if (end_date) {
      conditions.push(lte(inventoryDailySnapshots.snapshot_date, end_date))
    }

    const snapshots = await db
      .select({
        id: inventoryDailySnapshots.id,
        snapshot_date: inventoryDailySnapshots.snapshot_date,
        product_id: inventoryDailySnapshots.product_id,
        product_name: products.name,
        product_code: products.code,
        branch_id: inventoryDailySnapshots.branch_id,
        branch_name: branches.name,
        morning_count: inventoryDailySnapshots.morning_count,
        shift_handover: inventoryDailySnapshots.shift_handover,
        evening_count: inventoryDailySnapshots.evening_count,
        sales_reported: inventoryDailySnapshots.sales_reported,
        expected_closing: inventoryDailySnapshots.expected_closing,
        variance: inventoryDailySnapshots.variance,
        variance_percentage: inventoryDailySnapshots.variance_percentage,
        notes: inventoryDailySnapshots.notes,
        status: inventoryDailySnapshots.status,
        created_by: inventoryDailySnapshots.created_by,
        creator_name: users.full_name,
        approved_by: inventoryDailySnapshots.approved_by,
        approved_at: inventoryDailySnapshots.approved_at,
        created_at: inventoryDailySnapshots.created_at,
        updated_at: inventoryDailySnapshots.updated_at,
      })
      .from(inventoryDailySnapshots)
      .leftJoin(products, eq(inventoryDailySnapshots.product_id, products.id))
      .leftJoin(branches, eq(inventoryDailySnapshots.branch_id, branches.id))
      .leftJoin(users, eq(inventoryDailySnapshots.created_by, users.id))
      .where(and(...conditions))
      .orderBy(desc(inventoryDailySnapshots.snapshot_date))

    return {
      success: true,
      data: snapshots,
    }
  } catch (error) {
    console.error('Error getting snapshots:', error)
    return {
      success: false,
      error: 'Failed to get snapshots',
      data: [],
    }
  }
}

/**
 * Delete a snapshot (only if in draft status)
 * 
 * @param id - The snapshot ID
 * @returns Success or error
 */
export async function deleteSnapshot(id: string) {
  try {
    // Get existing snapshot
    const existing = await db
      .select()
      .from(inventoryDailySnapshots)
      .where(eq(inventoryDailySnapshots.id, id))
      .limit(1)

    if (!existing.length) {
      return {
        success: false,
        error: 'Snapshot not found',
      }
    }

    const snapshot = existing[0]

    // Only allow deletion of draft snapshots
    if (snapshot.status !== 'draft') {
      return {
        success: false,
        error: `Cannot delete snapshot with status '${snapshot.status}'`,
      }
    }

    await db
      .delete(inventoryDailySnapshots)
      .where(eq(inventoryDailySnapshots.id, id))

    revalidatePath('/dashboard/inventory/snapshots')

    return {
      success: true,
    }
  } catch (error) {
    console.error('Error deleting snapshot:', error)
    return {
      success: false,
      error: 'Failed to delete snapshot',
    }
  }
}


// ============================================================================
// APPROVAL WORKFLOW FUNCTIONS
// ============================================================================

/**
 * Approve a daily inventory snapshot
 * Requirements: 5.7, 5.8, 5.9
 * 
 * @param id - The snapshot ID
 * @param approved_by - The user ID approving the snapshot
 * @param ip_address - The IP address of the approver
 * @returns The approved snapshot or error
 */
export async function approveSnapshot(
  id: string,
  approved_by: string,
  ip_address: string
) {
  try {
    // Get existing snapshot
    const existing = await db
      .select()
      .from(inventoryDailySnapshots)
      .where(eq(inventoryDailySnapshots.id, id))
      .limit(1)

    if (!existing.length) {
      return {
        success: false,
        error: 'Snapshot not found',
      }
    }

    const snapshot = existing[0]

    // Check if snapshot is already approved or locked
    if (snapshot.status === 'approved') {
      return {
        success: false,
        error: 'Snapshot is already approved',
      }
    }

    if (snapshot.status === 'locked') {
      return {
        success: false,
        error: 'Cannot approve a locked snapshot',
      }
    }

    // Verify approver exists
    const approver = await db
      .select()
      .from(users)
      .where(eq(users.id, approved_by))
      .limit(1)

    if (!approver.length) {
      return {
        success: false,
        error: 'Approver not found',
      }
    }

    // Check if approver has Manager or Admin role
    if (approver[0].role !== 'Manager' && approver[0].role !== 'Admin') {
      return {
        success: false,
        error: 'Only Managers and Admins can approve snapshots',
      }
    }

    const now = new Date()

    // Update snapshot status to approved (Requirement 5.7, 5.9)
    const [updated] = await db
      .update(inventoryDailySnapshots)
      .set({
        status: 'approved',
        approved_by,
        approved_at: now,
      })
      .where(eq(inventoryDailySnapshots.id, id))
      .returning()

    // Create audit log entry (Requirement 5.9)
    await createAuditLog(
      approved_by,
      'approve',
      'snapshot',
      id,
      {
        old_value: { status: snapshot.status },
        new_value: { status: 'approved', approved_by, approved_at: now },
      },
      ip_address
    )

    revalidatePath('/dashboard/inventory/snapshots')

    return {
      success: true,
      data: updated,
    }
  } catch (error) {
    console.error('Error approving snapshot:', error)
    return {
      success: false,
      error: 'Failed to approve snapshot',
    }
  }
}

/**
 * Lock a daily inventory snapshot
 * Requirements: 5.8
 * 
 * @param id - The snapshot ID
 * @param locked_by - The user ID locking the snapshot
 * @param ip_address - The IP address of the user
 * @returns The locked snapshot or error
 */
export async function lockSnapshot(
  id: string,
  locked_by: string,
  ip_address: string
) {
  try {
    // Get existing snapshot
    const existing = await db
      .select()
      .from(inventoryDailySnapshots)
      .where(eq(inventoryDailySnapshots.id, id))
      .limit(1)

    if (!existing.length) {
      return {
        success: false,
        error: 'Snapshot not found',
      }
    }

    const snapshot = existing[0]

    // Check if snapshot is already locked
    if (snapshot.status === 'locked') {
      return {
        success: false,
        error: 'Snapshot is already locked',
      }
    }

    // Snapshots should be approved before locking
    if (snapshot.status !== 'approved') {
      return {
        success: false,
        error: 'Only approved snapshots can be locked',
      }
    }

    // Verify user exists
    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, locked_by))
      .limit(1)

    if (!user.length) {
      return {
        success: false,
        error: 'User not found',
      }
    }

    // Check if user has Admin role (only admins can lock)
    if (user[0].role !== 'Admin') {
      return {
        success: false,
        error: 'Only Admins can lock snapshots',
      }
    }

    // Update snapshot status to locked (Requirement 5.8)
    const [updated] = await db
      .update(inventoryDailySnapshots)
      .set({
        status: 'locked',
      })
      .where(eq(inventoryDailySnapshots.id, id))
      .returning()

    // Create audit log entry
    await createAuditLog(
      locked_by,
      'update',
      'snapshot',
      id,
      {
        old_value: { status: snapshot.status },
        new_value: { status: 'locked' },
      },
      ip_address
    )

    revalidatePath('/dashboard/inventory/snapshots')

    return {
      success: true,
      data: updated,
    }
  } catch (error) {
    console.error('Error locking snapshot:', error)
    return {
      success: false,
      error: 'Failed to lock snapshot',
    }
  }
}

/**
 * Get snapshots requiring approval
 * 
 * @param branch_id - The branch ID (optional)
 * @returns List of snapshots in draft status
 */
export async function getSnapshotsRequiringApproval(branch_id?: string) {
  try {
    const conditions = [eq(inventoryDailySnapshots.status, 'draft')]

    if (branch_id) {
      conditions.push(eq(inventoryDailySnapshots.branch_id, branch_id))
    }

    const snapshots = await db
      .select({
        id: inventoryDailySnapshots.id,
        snapshot_date: inventoryDailySnapshots.snapshot_date,
        product_id: inventoryDailySnapshots.product_id,
        product_name: products.name,
        product_code: products.code,
        branch_id: inventoryDailySnapshots.branch_id,
        branch_name: branches.name,
        morning_count: inventoryDailySnapshots.morning_count,
        shift_handover: inventoryDailySnapshots.shift_handover,
        evening_count: inventoryDailySnapshots.evening_count,
        sales_reported: inventoryDailySnapshots.sales_reported,
        expected_closing: inventoryDailySnapshots.expected_closing,
        variance: inventoryDailySnapshots.variance,
        variance_percentage: inventoryDailySnapshots.variance_percentage,
        notes: inventoryDailySnapshots.notes,
        status: inventoryDailySnapshots.status,
        created_by: inventoryDailySnapshots.created_by,
        creator_name: users.full_name,
        created_at: inventoryDailySnapshots.created_at,
      })
      .from(inventoryDailySnapshots)
      .leftJoin(products, eq(inventoryDailySnapshots.product_id, products.id))
      .leftJoin(branches, eq(inventoryDailySnapshots.branch_id, branches.id))
      .leftJoin(users, eq(inventoryDailySnapshots.created_by, users.id))
      .where(and(...conditions))
      .orderBy(desc(inventoryDailySnapshots.snapshot_date))

    return {
      success: true,
      data: snapshots,
    }
  } catch (error) {
    console.error('Error getting snapshots requiring approval:', error)
    return {
      success: false,
      error: 'Failed to get snapshots requiring approval',
      data: [],
    }
  }
}


// ============================================================================
// BULK OPERATIONS
// ============================================================================

/**
 * Create snapshots for all products in a branch for a specific date
 * 
 * @param branch_id - The branch ID
 * @param snapshot_date - The snapshot date
 * @param created_by - The user ID creating the snapshots
 * @returns Success or error
 */
export async function createBulkSnapshots(
  branch_id: string,
  snapshot_date: Date,
  created_by: string
) {
  try {
    // Get all active products
    const allProducts = await db
      .select()
      .from(products)
      .where(eq(products.active, true))

    if (!allProducts.length) {
      return {
        success: false,
        error: 'No active products found',
      }
    }

    // Get current inventory balances for all products using Drizzle queries
    const balances: Array<{ product_id: string; current_balance: number }> = []
    
    for (const product of allProducts) {
      const balanceResult = await getCurrentInventoryBalance(product.id, branch_id)
      if (balanceResult.success && balanceResult.balance !== null) {
        balances.push({
          product_id: product.id,
          current_balance: balanceResult.balance,
        })
      }
    }

    const balanceMap = new Map(
      balances.map((b) => [b.product_id, b.current_balance])
    )

    // Create snapshots for each product
    const snapshots = []
    for (const product of allProducts) {
      const currentBalance = balanceMap.get(product.id) || 0

      // Check if snapshot already exists
      const existing = await db
        .select()
        .from(inventoryDailySnapshots)
        .where(
          and(
            eq(inventoryDailySnapshots.snapshot_date, snapshot_date),
            eq(inventoryDailySnapshots.product_id, product.id),
            eq(inventoryDailySnapshots.branch_id, branch_id)
          )
        )
        .limit(1)

      if (existing.length > 0) {
        continue // Skip if already exists
      }

      // Initialize with current balance as morning count
      const calculations = calculateSnapshotVariance({
        morning_count: currentBalance,
        evening_count: currentBalance,
        sales_reported: 0,
        shift_handover: 0,
      })

      const snapshot = await db
        .insert(inventoryDailySnapshots)
        .values({
          snapshot_date,
          product_id: product.id,
          branch_id,
          morning_count: currentBalance,
          evening_count: currentBalance,
          shift_handover: 0,
          sales_reported: 0,
          expected_closing: calculations.expected_closing,
          variance: calculations.variance,
          variance_percentage: calculations.variance_percentage,
          notes: null,
          status: 'draft',
          created_by,
        })
        .returning()

      snapshots.push(snapshot[0])
    }

    revalidatePath('/dashboard/inventory/snapshots')

    return {
      success: true,
      data: snapshots,
      count: snapshots.length,
    }
  } catch (error) {
    console.error('Error creating bulk snapshots:', error)
    return {
      success: false,
      error: 'Failed to create bulk snapshots',
    }
  }
}

/**
 * Get variance summary for a date range
 * 
 * @param branch_id - The branch ID
 * @param start_date - Start date
 * @param end_date - End date
 * @returns Variance summary statistics
 */
export async function getVarianceSummary(
  branch_id: string,
  start_date: Date,
  end_date: Date
) {
  try {
    const snapshots = await getSnapshots(branch_id, start_date, end_date)

    if (!snapshots.success) {
      return snapshots
    }

    const data = snapshots.data

    const totalVariance = data.reduce(
      (sum, item) => sum + Math.abs(item.variance),
      0
    )
    const avgVariancePercentage =
      data.length > 0
        ? data.reduce((sum, item) => sum + Math.abs(item.variance_percentage), 0) /
          data.length
        : 0

    const criticalCount = data.filter(
      (item) => Math.abs(item.variance_percentage) > 5
    ).length
    const warningCount = data.filter(
      (item) =>
        Math.abs(item.variance_percentage) > 2 &&
        Math.abs(item.variance_percentage) <= 5
    ).length
    const normalCount = data.filter(
      (item) => Math.abs(item.variance_percentage) <= 2
    ).length

    return {
      success: true,
      data: {
        totalItems: data.length,
        totalVariance,
        avgVariancePercentage,
        criticalCount,
        warningCount,
        normalCount,
      },
    }
  } catch (error) {
    console.error('Error getting variance summary:', error)
    return {
      success: false,
      error: 'Failed to get variance summary',
    }
  }
}
