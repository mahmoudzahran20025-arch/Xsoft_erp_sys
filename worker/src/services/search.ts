/**
 * Search Service
 * 
 * Logic for full-text and filtered search.
 */

import { getDbInstance, schema } from '../db';
import { eq, and, or, like } from 'drizzle-orm';

export interface ProductSearchFilters {
    branch_id?: string;
    category_id?: string;
    query?: string;
}

export class SearchService {
    /**
     * Search products with Arabic support and branch filtering
     */
    static async searchProducts(filters: ProductSearchFilters) {
        const db = getDbInstance();
        const conditions = [eq(schema.products.active, true)];

        if (filters.category_id) {
            conditions.push(eq(schema.products.category_id, filters.category_id));
        }

        if (filters.query) {
            const q = `%${filters.query}%`;
            conditions.push(
                or(
                    like(schema.products.name, q),
                    like(schema.products.code, q)
                ) as any
            );
        }

        const query = db
            .select({
                id: schema.products.id,
                name: schema.products.name,
                code: schema.products.code,
                unit: schema.products.unit,
                cost_price: schema.products.cost_price,
                selling_price: schema.products.selling_price,
                category_id: schema.products.category_id,
                balance: schema.inventoryBalances.quantity,
            })
            .from(schema.products)
            .leftJoin(
                schema.inventoryBalances,
                and(
                    eq(schema.inventoryBalances.product_id, schema.products.id),
                    filters.branch_id ? eq(schema.inventoryBalances.branch_id, filters.branch_id) : undefined
                )
            )
            .where(and(...conditions))
            .limit(50);

        return await query.all();
    }
}
