/**
 * Inventory Snapshots Service
 *
 * Business logic for daily inventory snapshot operations.
 */

import { and, eq, gte, lte, desc } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import { getOperationalDate } from '../utils/date-utils';

export interface InventorySnapshot {
  id: string;
  branch_id: string;
  product_id: string;
  product_name?: string;
  product_code?: string;
  category_id?: string;
  category_name?: string;
  sub_category?: string;
  snapshot_date: string;
  morning_count: number;
  shift_handover: number;
  evening_count: number;
  sales_reported: number;
  expected_closing: number;
  actual_closing: number;
  variance: number;
  variance_percentage: number;
  notes?: string | null;
  status?: 'draft' | 'approved' | 'locked';
  created_by: string;
  created_at: string;
}

export interface CreateSnapshotInput {
  branch_id: string;
  product_id: string;
  morning_count: number;
  notes?: string;
  created_by: string;
}

export interface SnapshotFilters {
  branch_id?: string;
  product_id?: string;
  date_from?: Date;
  date_to?: Date;
  has_variance?: boolean;
  page?: number;
  limit?: number;
}

function toSnapshotResponse(row: any): InventorySnapshot {
  // Handle both nested format (from joins) and flat format (from direct selects)
  const data = row.inventory_daily_snapshots || row;
  const product = row.products || {};

  if (!data) {
    // Should not happen with new logic as we handle it in listSnapshots mapping, 
    // but good for safety if called elsewhere.
    throw new Error('Invalid snapshot data structure');
  }

  const snapshotDate = new Date(data.snapshot_date);
  const createdAt = new Date(data.created_at);

  return {
    id: data.id,
    branch_id: data.branch_id,
    product_id: data.product_id,
    product_name: product.name, // Will be populated from join
    product_code: product.code,
    category_id: product.category_id,
    sub_category: product.sub_category,
    category_name: row.categories?.name,
    snapshot_date: snapshotDate.toISOString(),
    morning_count: Number(data.morning_count),
    evening_count: Number(data.evening_count),
    shift_handover: Number(data.shift_handover ?? data.morning_count), // Fallback for legacy data
    sales_reported: Number(data.sales_reported ?? 0),
    expected_closing: Number(data.expected_closing),
    actual_closing: Number(data.evening_count),
    variance: Number(data.variance),
    variance_percentage: Number(data.variance_percentage),
    notes: data.notes ?? undefined,
    status: data.status,
    created_by: data.created_by,
    created_at: createdAt.toISOString(),
  };
}

async function getCurrentBalance(productId: string, branchId: string): Promise<number> {
  const db = getDatabase();
  const result = await db
    .select({
      quantity: schema.inventoryBalances.quantity,
    })
    .from(schema.inventoryBalances)
    .where(and(eq(schema.inventoryBalances.product_id, productId), eq(schema.inventoryBalances.branch_id, branchId)))
    .get();

  return Number(result?.quantity ?? 0);
}

function calculateVariance(expected: number, actual: number) {
  const variance = actual - expected;
  const variancePercentage = expected === 0 ? 0 : (variance / expected) * 100;
  return { variance, variancePercentage };
}

export async function listSnapshots(_env: Env, filters: SnapshotFilters = {}): Promise<InventorySnapshot[]> {
  const db = getDatabase();
  const conditions = [eq(schema.products.active, true)];

  if (filters.product_id) {
    conditions.push(eq(schema.products.id, filters.product_id));
  }

  // We need branch_id for the LEFT JOIN condition to map snapshots correctly
  // If not provided, we can't effectively join for a "Grid View", but we'll try to handle it.
  const branchId = filters.branch_id;

  // Join conditions: match product AND branch AND date range
  const joinConditions = [eq(schema.inventoryDailySnapshots.product_id, schema.products.id)];

  if (branchId) {
    joinConditions.push(eq(schema.inventoryDailySnapshots.branch_id, branchId));
  }

  if (filters.date_from) {
    joinConditions.push(gte(schema.inventoryDailySnapshots.snapshot_date, filters.date_from.toISOString()));
  }
  if (filters.date_to) {
    joinConditions.push(lte(schema.inventoryDailySnapshots.snapshot_date, filters.date_to.toISOString()));
  }

  const limit = Math.max(1, Math.min(filters.limit ?? 200, 1000));
  const page = Math.max(1, filters.page ?? 1);
  const offset = (page - 1) * limit;

  const rows = await db
    .select({
      inventory_daily_snapshots: schema.inventoryDailySnapshots, // Nullable
      products: {
        id: schema.products.id,
        name: schema.products.name,
        category_id: schema.products.category_id,
        sub_category: schema.products.sub_category,
        code: schema.products.code,
      },
      categories: {
        name: schema.categories.name
      }
    })
    .from(schema.products) // PRIMARY SOURCE
    .leftJoin(schema.inventoryDailySnapshots, and(...joinConditions))
    .leftJoin(schema.categories, eq(schema.products.category_id, schema.categories.id))
    .where(and(...conditions))
    .orderBy(desc(schema.inventoryDailySnapshots.snapshot_date)) // Note: Nulls come last usually
    .limit(limit)
    .offset(offset)
    .all();

  console.log(`[Snapshots] List params: Limit=${limit}, Offset=${offset}, ProductId=${filters.product_id}, Branch=${branchId}`);
  console.log(`[Snapshots] Rows found: ${rows.length}`);
  if (rows.length > 0) {
    console.log(`[Snapshots] Sample row:`, JSON.stringify(rows[0]));
  }
  if (rows.length > 0 && !rows[0].categories) {
    console.warn(`[Snapshots] Warning: Category join returned null for product ${rows[0].products.id}`);
  }

  return rows.map(row => {
    const p = row.products;
    const s = row.inventory_daily_snapshots;

    if (s) {
      return toSnapshotResponse(row);
    }

    // Synthesize empty snapshot
    return {
      id: `temp__SEP__${branchId}__SEP__${p.id}`, // Client knows it's temporary, encoded for lazy creation
      branch_id: branchId || '',
      product_id: p.id,
      product_name: p.name,
      product_code: p.code,
      category_id: p.category_id ?? undefined,
      sub_category: p.sub_category ?? undefined,
      category_name: row.categories?.name,
      snapshot_date: filters.date_from?.toISOString() || new Date().toISOString(),
      morning_count: 0,
      shift_handover: 0,
      evening_count: 0,
      sales_reported: 0,
      expected_closing: 0,
      actual_closing: 0,
      variance: 0,
      variance_percentage: 0,
      created_by: '',
      created_at: new Date().toISOString(),
      status: 'draft' as any
    };
  });
}

export async function getSnapshotById(_env: Env, snapshotId: string): Promise<InventorySnapshot | null> {
  const db = getDatabase();
  const row = await db
    .select()
    .from(schema.inventoryDailySnapshots)
    .where(eq(schema.inventoryDailySnapshots.id, snapshotId))
    .get();

  return row ? toSnapshotResponse(row) : null;
}

// Helper to get yesterday's operational date
function getYesterday(dateStr: string): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() - 1);
  return d.toISOString();
}

export async function createMorningSnapshot(_env: Env, input: CreateSnapshotInput): Promise<InventorySnapshot> {
  const db = getDatabase();
  const now = new Date();

  // OPERATIONAL DAY LOGIC
  const currentOpDate = getOperationalDate(now);
  const yesterdayOpDate = getYesterday(currentOpDate);

  // 1. "THE TRAP": Check if Yesterday's snapshot was Auto-Closed (Estimated)
  // If so, we treat THIS morning count as the REAL evening count of yesterday.
  const yesterdaySnapshot = await db
    .select()
    .from(schema.inventoryDailySnapshots)
    .where(and(
      eq(schema.inventoryDailySnapshots.snapshot_date, yesterdayOpDate),
      eq(schema.inventoryDailySnapshots.product_id, input.product_id),
      eq(schema.inventoryDailySnapshots.branch_id, input.branch_id)
    ))
    .get();

  if (yesterdaySnapshot && (yesterdaySnapshot.notes?.includes('AUTO-CLOSED') || yesterdaySnapshot.notes?.includes('Estimated'))) {
    console.log(`[InvLogic] Correcting Yesterday's Snapshot (${yesterdaySnapshot.id}) with Morning Count: ${input.morning_count}`);

    // Recalculate Yesterday's stats with the REAL count (which is today's morning count)
    const expected = yesterdaySnapshot.expected_closing; // Keep original expected
    const { variance, variancePercentage } = calculateVariance(expected, input.morning_count);

    await db.update(schema.inventoryDailySnapshots)
      .set({
        evening_count: input.morning_count, // Overwrite estimated count
        variance,
        variance_percentage: variancePercentage,
        notes: `${yesterdaySnapshot.notes} | CORRECTED by Morning Shift`,
        updated_at: now.toISOString()
      })
      .where(eq(schema.inventoryDailySnapshots.id, yesterdaySnapshot.id))
      .run();
  }

  // 2. Proceed with Today's Morning Snapshot Creation/Update
  const expectedClosing = await getCurrentBalance(input.product_id, input.branch_id);
  const { variance, variancePercentage } = calculateVariance(expectedClosing, input.morning_count);
  let id = crypto.randomUUID();

  // Check for existing snapshot first (Manual UPSERT)
  const existing = await db
    .select()
    .from(schema.inventoryDailySnapshots)
    .where(and(
      eq(schema.inventoryDailySnapshots.snapshot_date, currentOpDate),
      eq(schema.inventoryDailySnapshots.product_id, input.product_id),
      eq(schema.inventoryDailySnapshots.branch_id, input.branch_id)
    ))
    .get();

  if (existing) {
    if (existing.status === 'draft') {
      await db.update(schema.inventoryDailySnapshots)
        .set({
          morning_count: input.morning_count,
          shift_handover: input.morning_count,
          updated_at: now.toISOString(),
          notes: input.notes ?? null
        })
        .where(eq(schema.inventoryDailySnapshots.id, existing.id))
        .run();
    }
    id = existing.id;
  } else {
    // Insert new
    await db.insert(schema.inventoryDailySnapshots).values({
      id,
      snapshot_date: currentOpDate,
      product_id: input.product_id,
      branch_id: input.branch_id,
      morning_count: input.morning_count,
      shift_handover: input.morning_count,
      evening_count: input.morning_count, // Initially equal
      sales_reported: 0,
      expected_closing: expectedClosing,
      variance,
      variance_percentage: variancePercentage,
      notes: input.notes ?? null,
      status: 'draft',
      created_by: input.created_by,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    });
  }

  const created = await db
    .select({
      inventory_daily_snapshots: schema.inventoryDailySnapshots,
      products: {
        name: schema.products.name,
        code: schema.products.code,
        category_id: schema.products.category_id,
        sub_category: schema.products.sub_category
      }
    })
    .from(schema.inventoryDailySnapshots)
    .leftJoin(schema.products, eq(schema.inventoryDailySnapshots.product_id, schema.products.id))
    .where(eq(schema.inventoryDailySnapshots.id, id))
    .get();

  if (!created) {
    throw new Error('Failed to create snapshot');
  }

  return toSnapshotResponse(created);
}

export async function closeEveningSnapshot(
  _env: Env,
  snapshotId: string,
  eveningCount: number | null, // Allow null for "Estimated/Soft Close"
  notes?: string
): Promise<InventorySnapshot> {
  const db = getDatabase();
  const existing = await db
    .select()
    .from(schema.inventoryDailySnapshots)
    .where(eq(schema.inventoryDailySnapshots.id, snapshotId))
    .get();

  if (!existing) {
    throw new Error('Snapshot not found');
  }

  const expectedClosing = await getCurrentBalance(existing.product_id, existing.branch_id);
  const updatedAt = new Date();

  let finalEveningCount: number;
  let finalNotes = notes ?? existing.notes;
  let variance = 0;
  let variancePercentage = 0;

  // FALLBACK LOGIC
  if (eveningCount === null || eveningCount === undefined) {
    // Use Expected as "Estimated Actual"
    finalEveningCount = expectedClosing;
    finalNotes = (finalNotes ? finalNotes + ' | ' : '') + 'AUTO-CLOSED: Estimated';
    // Variance is 0 by definition when estimating
    variance = 0;
    variancePercentage = 0;
  } else {
    finalEveningCount = eveningCount;
    // Normal closure
    const v = calculateVariance(expectedClosing, eveningCount);
    variance = v.variance;
    variancePercentage = v.variancePercentage;
  }

  await db
    .update(schema.inventoryDailySnapshots)
    .set({
      evening_count: finalEveningCount,
      expected_closing: expectedClosing,
      variance,
      variance_percentage: variancePercentage,
      notes: finalNotes,
      status: 'approved', // Auto-approve on close
      updated_at: updatedAt.toISOString(),
    })
    .where(eq(schema.inventoryDailySnapshots.id, snapshotId))
    .run();

  const updated = await db
    .select({
      inventory_daily_snapshots: schema.inventoryDailySnapshots,
      products: {
        name: schema.products.name,
        code: schema.products.code,
        category_id: schema.products.category_id,
        sub_category: schema.products.sub_category
      }
    })
    .from(schema.inventoryDailySnapshots)
    .leftJoin(schema.products, eq(schema.inventoryDailySnapshots.product_id, schema.products.id))
    .where(eq(schema.inventoryDailySnapshots.id, snapshotId))
    .get();

  if (!updated) {
    throw new Error('Failed to update snapshot');
  }

  return toSnapshotResponse(updated);
}

export async function updateSnapshot(
  _env: Env,
  snapshotId: string,
  data: { evening_count?: number; shift_handover?: number; morning_count?: number; notes?: string }
): Promise<InventorySnapshot> {
  const db = getDatabase();

  // LAZY CREATION LOGIC: Handle "temp__SEP__BRANCH__SEP__PRODUCT" IDs
  if (snapshotId.includes('__SEP__')) {
    const parts = snapshotId.replace('temp__SEP__', '').split('__SEP__');
    if (parts.length === 2) {
      const [branchId, productId] = parts;
      console.log(`[Snapshots] Lazy creating snapshot for ${productId} @ ${branchId}`);

      // Create the snapshot first
      const newSnapshot = await createMorningSnapshot(_env, {
        branch_id: branchId,
        product_id: productId,
        morning_count: data.morning_count ?? 0,
        notes: data.notes,
        created_by: 'auto_created_on_edit'
      });

      // If we only needed to update morning_count/notes, we are done (passed to create).
      // BUT if we have evening_count or shift_handover, we need to apply them to the NEW snapshot.
      if (data.evening_count !== undefined || data.shift_handover !== undefined) {
        return updateSnapshot(_env, newSnapshot.id, data);
      }
      return newSnapshot;
    }
  }

  const existing = await db
    .select()
    .from(schema.inventoryDailySnapshots)
    .where(eq(schema.inventoryDailySnapshots.id, snapshotId))
    .get();

  if (!existing) {
    // If ID is NOT temp but not found, check if it's a valid ID format?
    // For now, throw default error.
    throw new Error('Snapshot not found');
  }

  // Calculate new values if input provided
  const updates: any = {
    updated_at: new Date().toISOString(),
  };

  if (data.notes !== undefined) updates.notes = data.notes;
  if (data.morning_count !== undefined) updates.morning_count = data.morning_count;
  if (data.shift_handover !== undefined) updates.shift_handover = data.shift_handover;

  // Logic for Evening Update (Variance calc)
  if (data.evening_count !== undefined) {
    updates.evening_count = data.evening_count;
    const expectedClosing = await getCurrentBalance(existing.product_id, existing.branch_id);
    const { variance, variancePercentage } = calculateVariance(expectedClosing, data.evening_count);
    updates.expected_closing = expectedClosing;
    updates.variance = variance;
    updates.variance_percentage = variancePercentage;
  }

  await db
    .update(schema.inventoryDailySnapshots)
    .set(updates)
    .where(eq(schema.inventoryDailySnapshots.id, snapshotId))
    .run();

  const updated = await db
    .select({
      inventory_daily_snapshots: schema.inventoryDailySnapshots,
      products: {
        name: schema.products.name,
        code: schema.products.code,
        category_id: schema.products.category_id,
        sub_category: schema.products.sub_category
      }
    })
    .from(schema.inventoryDailySnapshots)
    .leftJoin(schema.products, eq(schema.inventoryDailySnapshots.product_id, schema.products.id))
    .where(eq(schema.inventoryDailySnapshots.id, snapshotId))
    .get();

  if (!updated) {
    throw new Error('Failed to update snapshot');
  }

  return toSnapshotResponse(updated);
}

export async function approveSnapshot(_env: Env, snapshotId: string, approvedBy: string): Promise<InventorySnapshot> {
  const db = getDatabase();
  const updatedAt = new Date();

  await db
    .update(schema.inventoryDailySnapshots)
    .set({
      status: 'approved',
      approved_by: approvedBy,
      approved_at: updatedAt.toISOString(),
      updated_at: updatedAt.toISOString(),
    })
    .where(eq(schema.inventoryDailySnapshots.id, snapshotId))
    .run();

  const updated = await db
    .select({
      inventory_daily_snapshots: schema.inventoryDailySnapshots,
      products: {
        name: schema.products.name,
        code: schema.products.code,
        category_id: schema.products.category_id,
        sub_category: schema.products.sub_category
      }
    })
    .from(schema.inventoryDailySnapshots)
    .leftJoin(schema.products, eq(schema.inventoryDailySnapshots.product_id, schema.products.id))
    .where(eq(schema.inventoryDailySnapshots.id, snapshotId))
    .get();

  if (!updated) {
    throw new Error('Failed to approve snapshot');
  }

  return toSnapshotResponse(updated);
}

export async function createBulkSnapshots(_env: Env, snapshots: CreateSnapshotInput[]): Promise<InventorySnapshot[]> {
  const results: InventorySnapshot[] = [];
  for (const snapshot of snapshots) {
    const created = await createMorningSnapshot(_env, snapshot);
    results.push(created);
  }
  return results;
}
