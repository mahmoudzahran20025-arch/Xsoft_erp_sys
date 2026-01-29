
import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { getDatabase, schema } from '../db';
import { createMorningSnapshot, closeEveningSnapshot, getSnapshotById } from '../services/snapshots';
import { and, eq } from 'drizzle-orm';
import { getOperationalDate } from '../utils/date-utils';

export function registerTestRoutes(router: Router): void {
    router.post('/api/test/inventory-logic', async (request: any, env: Env) => {
        const db = getDatabase();
        const logs: string[] = [];
        const log = (msg: string) => logs.push(msg);

        try {
            // 1. Setup: Ensure product exists
            const testProductId = 'prod_test_trap_001';
            const branchId = 'branch_main_001';
            const userId = 'user_test_001';
            const now = new Date();
            const todayOpDate = getOperationalDate(now);

            // Helper to get yesterday
            const d = new Date(todayOpDate);
            d.setDate(d.getDate() - 1);
            const yesterdayOpDate = d.toISOString();

            log(`Starting Test Sequence at ${now.toISOString()}`);
            log(`Today Op Date: ${todayOpDate}`);
            log(`Yesterday Op Date: ${yesterdayOpDate}`);

            // cleanup
            await db.delete(schema.inventoryDailySnapshots).where(eq(schema.inventoryDailySnapshots.product_id, testProductId)).run();
            await db.delete(schema.products).where(eq(schema.products.id, testProductId)).run();

            // Create Product
            await db.insert(schema.products).values({
                id: testProductId,
                code: 'TEST-TRAP',
                name: 'Test Product Trap',
                category_id: 'cat_canned',
                unit: 'Pcs',
                created_at: now.toISOString(),
                updated_at: now.toISOString()
            }).run();

            // Ensure Balance
            await db.insert(schema.inventoryBalances).values({
                branch_id: branchId,
                product_id: testProductId,
                quantity: 100,
                last_updated_at: now.toISOString(),
                version: 1
            }).run();

            // ---------------------------------------------------------
            // SCENARIO 1: "Soft Close" & "The Trap"
            // ---------------------------------------------------------

            // Step 1: Create Yesterday's Morning Snapshot (Normal)
            // We manually insert it to simulate yesterday state
            const yesterdaySnapshotId = `snap_yesterday_${testProductId}`;
            await db.insert(schema.inventoryDailySnapshots).values({
                id: yesterdaySnapshotId,
                snapshot_date: yesterdayOpDate,
                branch_id: branchId,
                product_id: testProductId,
                morning_count: 100,
                shift_handover: 100,
                evening_count: 0, // Placeholder
                sales_reported: 0,
                expected_closing: 100,
                variance: 0,
                variance_percentage: 0,
                status: 'draft',
                created_by: userId,
                created_at: yesterdayOpDate,
                updated_at: yesterdayOpDate
            }).run();
            log(`Created Yesterday's Snapshot (Draft)`);

            // Step 2: Perform Soft Close on Yesterday (Estimate)
            // Closing with NULL evening count
            await closeEveningSnapshot(env, yesterdaySnapshotId, null, 'Closing early, counting tomorrow');

            const yesterdayClosed = await getSnapshotById(env, yesterdaySnapshotId);
            if (!yesterdayClosed?.notes?.includes('Estimated')) throw new Error('Soft close failed to add Estimated note');
            if (yesterdayClosed.evening_count !== 100) throw new Error(`Soft close failed: Expected 100 (Expected), got ${yesterdayClosed.evening_count}`);
            log('Soft Close Verified: Evening Count estimated as 100');

            // Step 3: Morning Shift Today (The Trap)
            // Actual count is found to be 95 (so 5 missing from yesterday)
            const morningInput = {
                branch_id: branchId,
                product_id: testProductId,
                morning_count: 95,
                created_by: userId,
                notes: 'Found 95 this morning'
            };

            log('Creating Today Morning Snapshot with 95...');
            const todaySnapshot = await createMorningSnapshot(env, morningInput);

            // Step 4: Verify Retroactive Update
            const yesterdayCorrected = await getSnapshotById(env, yesterdaySnapshotId);
            log(`Yesterday Corrected Count: ${yesterdayCorrected?.evening_count}`);
            log(`Yesterday Variance: ${yesterdayCorrected?.variance}`);
            log(`Yesterday Notes: ${yesterdayCorrected?.notes}`);

            if (yesterdayCorrected?.evening_count !== 95) throw new Error('The Trap Failed: Yesterday evening count not updated');
            if (yesterdayCorrected?.variance !== -5) throw new Error('The Trap Failed: Variance not recalculated');
            if (!yesterdayCorrected?.notes?.includes('CORRECTED')) throw new Error('The Trap Failed: Notes not updated');

            log('SUCCESS: The Trap Logic Verified!');

            return successResponse({ logs });
        } catch (error: any) {
            log(`ERROR: ${error.message}`);
            return ErrorResponses.internalError(logs.join('\n'));
        }
    });
}
