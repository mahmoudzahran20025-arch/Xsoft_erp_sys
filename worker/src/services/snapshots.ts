/**
 * Inventory Snapshots Service
 *
 * Business logic for daily inventory snapshot operations.
 */

import { and, eq, gte, lte, desc, ne } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import { getOperationalDate } from '../utils/date-utils';

export interface InventorySnapshot {
  id: string;
  branch_id: string;
  product_id: string;
  snapshot_date: string;
  morning_count: number;
  evening_count: number;
  expected_closing: number;
  actual_closing: number;
  variance: number;
  variance_percentage: number;
  notes?: string | null;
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

function toSnapshotResponse(row: typeof schema.inventoryDailySnapshots.$inferSelect): InventorySnapshot {
  const snapshotDate = new Date(row.snapshot_date);
  const createdAt = new Date(row.created_at);
  return {
    id: row.id,
    branch_id: row.branch_id,
    product_id: row.product_id,
    snapshot_date: snapshotDate.toISOString(),
    morning_count: Number(row.morning_count),
    evening_count: Number(row.evening_count),
    expected_closing: Number(row.expected_closing),
    actual_closing: Number(row.evening_count),
    variance: Number(row.variance),
    variance_percentage: Number(row.variance_percentage),
    notes: row.notes ?? undefined,
    created_by: row.created_by,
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
  const conditions = [] as any[];

  if (filters.branch_id) conditions.push(eq(schema.inventoryDailySnapshots.branch_id, filters.branch_id));
  if (filters.product_id) conditions.push(eq(schema.inventoryDailySnapshots.product_id, filters.product_id));
  if (filters.date_from) conditions.push(gte(schema.inventoryDailySnapshots.snapshot_date, filters.date_from.toISOString()));
  if (filters.date_to) conditions.push(lte(schema.inventoryDailySnapshots.snapshot_date, filters.date_to.toISOString()));
  if (filters.has_variance === true) conditions.push(ne(schema.inventoryDailySnapshots.variance, 0));

  const limit = Math.max(1, Math.min(filters.limit ?? 50, 200));
  const page = Math.max(1, filters.page ?? 1);
  const offset = (page - 1) * limit;

  const rows = await db
    .select()
    .from(schema.inventoryDailySnapshots)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.inventoryDailySnapshots.snapshot_date))
    .limit(limit)
    .offset(offset)
    .all();

  return rows.map(toSnapshotResponse);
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

export async function createMorningSnapshot(_env: Env, input: CreateSnapshotInput): Promise<InventorySnapshot> {
  const db = getDatabase();
  const expectedClosing = await getCurrentBalance(input.product_id, input.branch_id);
  const { variance, variancePercentage } = calculateVariance(expectedClosing, input.morning_count);



  let id = crypto.randomUUID();
  const now = new Date();

  // OPERATIONAL DAY LOGIC:
  // If created at 2 AM (before 7 AM closing), it belongs to the previous business day.
  const operationalDate = new Date(getOperationalDate(now));

  // Check for existing snapshot first (Manual UPSERT)
  const existing = await db
    .select()
    .from(schema.inventoryDailySnapshots)
    .where(and(
      eq(schema.inventoryDailySnapshots.snapshot_date, operationalDate.toISOString()),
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
    // Use the existing ID for the final fetch
    id = existing.id;
  } else {
    // Insert new
    await db.insert(schema.inventoryDailySnapshots).values({
      id,
      snapshot_date: operationalDate.toISOString(),
      product_id: input.product_id,
      branch_id: input.branch_id,
      morning_count: input.morning_count,
      shift_handover: input.morning_count,
      evening_count: input.morning_count,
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
    .select()
    .from(schema.inventoryDailySnapshots)
    .where(and(
      eq(schema.inventoryDailySnapshots.snapshot_date, operationalDate.toISOString()),
      eq(schema.inventoryDailySnapshots.product_id, input.product_id),
      eq(schema.inventoryDailySnapshots.branch_id, input.branch_id)
    ))
    .get();

  if (!created) {
    throw new Error('Failed to create snapshot');
  }

  return toSnapshotResponse(created);
}

export async function closeEveningSnapshot(
  _env: Env,
  snapshotId: string,
  eveningCount: number,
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
  const { variance, variancePercentage } = calculateVariance(expectedClosing, eveningCount);
  const updatedAt = new Date();

  await db
    .update(schema.inventoryDailySnapshots)
    .set({
      evening_count: eveningCount,
      expected_closing: expectedClosing,
      variance,
      variance_percentage: variancePercentage,
      notes: notes ?? existing.notes,
      updated_at: updatedAt.toISOString(),
    })
    .where(eq(schema.inventoryDailySnapshots.id, snapshotId))
    .run();

  const updated = await db
    .select()
    .from(schema.inventoryDailySnapshots)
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
  data: { evening_count: number; notes?: string }
): Promise<InventorySnapshot> {
  return closeEveningSnapshot(_env, snapshotId, data.evening_count, data.notes);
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
    .select()
    .from(schema.inventoryDailySnapshots)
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
