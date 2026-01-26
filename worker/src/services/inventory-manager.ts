/**
 * Inventory Manager Service
 * 
 * Central engine for atomic inventory operations, batching, and real-time balance tracking.
 */

import { eq, and, sql } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import type { NewInventoryMovement } from '../db/schema';

export interface InventoryMovementRequest extends Omit<NewInventoryMovement, 'id' | 'created_at' | 'running_balance'> {
    id?: string;
    created_at?: string;
}

export interface BatchMovementResponse {
    success: boolean;
    movements: string[]; // IDs of created movements
    eventGroupId?: string;
}

/**
 * The InventoryManager is the "Solid Engine" for all inventory logic.
 * It ensures that every movement is perfectly synced with the balance table.
 */
export class InventoryManager {
    /**
   * Process a batch of movements atomically.
   */
    static async processBatch(
        movements: InventoryMovementRequest[],
        options: { eventType?: 'delivery' | 'audit' | 'return'; createdBy: string; metadata?: any; eventGroupId?: string }
    ): Promise<BatchMovementResponse> {
        const db = getDatabase();
        const eventGroupId = options.eventGroupId || crypto.randomUUID();

        // 1. Create/Ensure Event Group
        const eventGroup = {
            id: eventGroupId,
            type: options.eventType || 'delivery',
            status: 'processing' as const,
            metadata: JSON.stringify(options.metadata || {}),
            created_by: options.createdBy,
            created_at: new Date().toISOString(),
        };

        try {
            const branchProductPairs = [...new Set(movements.map(m => `${m.branch_id}:${m.product_id}`))];

            const initialBalances = await db
                .select()
                .from(schema.inventoryBalances)
                .where(
                    sql`${schema.inventoryBalances.branch_id} || ':' || ${schema.inventoryBalances.product_id} IN ${branchProductPairs}`
                )
                .all();

            const balanceMap = new Map<string, number>();
            initialBalances.forEach(b => balanceMap.set(`${b.branch_id}:${b.product_id}`, Number(b.quantity)));

            const now = new Date().toISOString();
            const movementInserts: any[] = [];
            const balanceUpdates: any[] = [];

            for (const req of movements) {
                const key = `${req.branch_id}:${req.product_id}`;
                const currentQty = balanceMap.get(key) || 0;
                const newQty = currentQty + Number(req.quantity);

                const movementId = req.id || crypto.randomUUID();

                movementInserts.push(
                    db.insert(schema.inventoryMovements).values({
                        ...req,
                        id: movementId,
                        running_balance: newQty,
                        event_group_id: eventGroupId,
                        created_at: req.created_at || now,
                    })
                );

                balanceUpdates.push(
                    db
                        .insert(schema.inventoryBalances)
                        .values({
                            branch_id: req.branch_id,
                            product_id: req.product_id,
                            quantity: newQty,
                            last_transaction_id: movementId,
                            last_updated_at: now,
                            version: 1,
                        })
                        .onConflictDoUpdate({
                            target: [schema.inventoryBalances.branch_id, schema.inventoryBalances.product_id],
                            set: {
                                quantity: newQty,
                                last_transaction_id: movementId,
                                last_updated_at: now,
                                version: sql`${schema.inventoryBalances.version} + 1`,
                            },
                        })
                );

                balanceMap.set(key, newQty);
            }

            const batchOps: any[] = [];
            if (!options.eventGroupId) {
                batchOps.push(db.insert(schema.eventGroups).values(eventGroup));
            }

            batchOps.push(...movementInserts);
            batchOps.push(...balanceUpdates);

            if (!options.eventGroupId) {
                batchOps.push(db.update(schema.eventGroups).set({ status: 'completed' }).where(eq(schema.eventGroups.id, eventGroupId)));
            }

            await db.batch(batchOps as any);

            return {
                success: true,
                movements: movements.map(m => m.id || ''),
                eventGroupId,
            };
        } catch (error) {
            console.error('Inventory Batch Failure:', error);
            throw error;
        }
    }

    /**
     * Atomic inter-branch transfer
     */
    static async processTransfer(
        data: {
            items: Array<{ productId: string; quantity: number }>;
            fromBranchId: string;
            toBranchId: string;
            createdBy: string;
            documentId: string;
        }
    ): Promise<BatchMovementResponse> {
        const movements: InventoryMovementRequest[] = [];

        for (const item of data.items) {
            // 1. Outflow from source
            movements.push({
                product_id: item.productId,
                branch_id: data.fromBranchId,
                movement_type: 'transfer_out',
                quantity: -Math.abs(item.quantity),
                reference_type: 'document',
                reference_id: data.documentId,
                created_by: data.createdBy,
            });

            // 2. Inflow into destination
            movements.push({
                product_id: item.productId,
                branch_id: data.toBranchId,
                movement_type: 'transfer_in',
                quantity: Math.abs(item.quantity),
                reference_type: 'document',
                reference_id: data.documentId,
                created_by: data.createdBy,
            });
        }

        return this.processBatch(movements, {
            eventType: 'delivery',
            createdBy: data.createdBy,
            metadata: { documentId: data.documentId, type: 'inter_branch_transfer' }
        });
    }

    /**
   * Ingest external POS sales data and update snapshots/variances
   */
    static async syncExternalSales(
        _env: any,
        branchId: string,
        date: string, // YYYY-MM-DD
        salesData: Array<{ productId: string; netSalesQty: number }>
    ) {
        const db = getDatabase();

        const batch = salesData.map((item) => {
            // Logic: variance = reported_sales - (morning_count + arrivals - evening_count)
            // This is computed in the SQL update for performance
            return db
                .update(schema.inventoryDailySnapshots)
                .set({
                    sales_reported: item.netSalesQty,
                    // Variance = Sales Reported - (Expected Sales calculated from counts)
                    // We assume expected_closing in snapshot represents (morning_count + sum(movements))
                    // So if evening_count is what we have, then (expected_closing - evening_count) is what we SHOULD have sold.
                    variance: sql`${item.netSalesQty} - (${schema.inventoryDailySnapshots.expected_closing} - ${schema.inventoryDailySnapshots.evening_count})`,
                    variance_percentage: sql`(${item.netSalesQty} - (${schema.inventoryDailySnapshots.expected_closing} - ${schema.inventoryDailySnapshots.evening_count})) / NULLIF(${schema.inventoryDailySnapshots.expected_closing}, 0) * 100`,
                    updated_at: new Date().toISOString(),
                })
                .where(
                    and(
                        eq(schema.inventoryDailySnapshots.branch_id, branchId),
                        eq(schema.inventoryDailySnapshots.product_id, item.productId),
                        eq(schema.inventoryDailySnapshots.snapshot_date, date)
                    )
                );
        });

        return await db.batch(batch as any);
    }
}
