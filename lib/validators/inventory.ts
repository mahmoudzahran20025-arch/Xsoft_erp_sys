/**
 * Inventory Validators
 * 
 * Zod schemas for inventory operations
 * Based on schema.ts enum definitions
 */

import { z } from 'zod';

/**
 * Valid movement types for inventory
 */
export const MovementTypeSchema = z.enum([
    'purchase',
    'sale',
    'transfer_in',
    'transfer_out',
    'return',
    'waste',
    'adjustment',
    'opening_balance'
]);

export type MovementType = z.infer<typeof MovementTypeSchema>;

/**
 * Validate movement type
 */
export function isValidMovementType(type: string): type is MovementType {
    return MovementTypeSchema.safeParse(type).success;
}

/**
 * Movement input validation schema
 */
export const InventoryMovementInputSchema = z.object({
    product_id: z.string().uuid(),
    branch_id: z.string().uuid(),
    movement_type: MovementTypeSchema,
    quantity: z.number().positive(),
    reference_type: z.string().nullable().optional(),
    reference_id: z.string().nullable().optional(),
    created_by: z.string().uuid(),
    notes: z.string().nullable().optional(),
});

export type ValidatedInventoryMovementInput = z.infer<typeof InventoryMovementInputSchema>;

/**
 * Stock adjustment input validation schema
 */
export const StockAdjustmentInputSchema = z.object({
    product_id: z.string().uuid(),
    branch_id: z.string().uuid(),
    quantity: z.number(),
    created_by: z.string().uuid(),
    notes: z.string().optional(),
});

export type ValidatedStockAdjustmentInput = z.infer<typeof StockAdjustmentInputSchema>;
