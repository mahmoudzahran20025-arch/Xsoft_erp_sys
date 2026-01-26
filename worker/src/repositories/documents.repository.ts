
import { getSQLExecutor } from '../db/sql/executor';
import type { Document, NewDocument, DocumentItem, NewDocumentItem } from '../db/schema';

export class DocumentsRepository {
    private executor = getSQLExecutor();

    /**
     * Get document by ID with items
     */
    async getById(id: string): Promise<(Document & { items: DocumentItem[] }) | null> {
        const document = await this.executor.queryOne<Document>(
            `SELECT * FROM documents WHERE id = ?`,
            [id]
        );

        if (!document) return null;

        const { rows: items } = await this.executor.query<DocumentItem>(
            `SELECT * FROM document_items WHERE document_id = ?`,
            [id]
        );

        return { ...document, items };
    }

    /**
     * Create document with items in transaction
     */
    async create(
        document: NewDocument,
        items: NewDocumentItem[]
    ): Promise<Document> {
        const statements = [];

        // Insert Document
        statements.push({
            sql: `
                INSERT INTO documents (
                    id, document_number, document_type, document_date, 
                    branch_id, destination_branch_id, status, fulfillment_status,
                    total_amount, notes, created_by, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            params: [
                document.id,
                document.document_number,
                document.document_type,
                document.document_date,
                document.branch_id,
                document.destination_branch_id || null,
                document.status || 'draft',
                document.fulfillment_status || 'unfulfilled',
                document.total_amount || 0,
                document.notes || null,
                document.created_by,
                document.created_at,
                document.updated_at
            ]
        });

        // Insert Items
        for (const item of items) {
            statements.push({
                sql: `
                    INSERT INTO document_items (
                        id, document_id, product_id, quantity, 
                        unit_price, total_price, notes,
                        requested_quantity, accepted_quantity, rejection_reason
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `,
                params: [
                    item.id,
                    item.document_id,
                    item.product_id,
                    item.quantity,
                    item.unit_price,
                    item.total_price,
                    item.notes || null,
                    // Factory Order Fields
                    item.requested_quantity || null,
                    item.accepted_quantity || null,
                    item.rejection_reason || null
                ]
            });
        }

        const result = await this.executor.batch(statements);

        if (!result.success) {
            throw new Error(result.error || 'Failed to create document');
        }

        return document as Document;
    }

    /**
     * Factory: Fulfill an order (Approve/Reject items)
     */
    async fulfillFactoryOrder(
        documentId: string,
        items: { id: string; accepted_quantity: number; rejection_reason?: string }[],
        userId: string
    ): Promise<boolean> {
        const now = new Date().toISOString();
        const statements = [];

        // Update Items
        for (const item of items) {
            statements.push({
                sql: `
                    UPDATE document_items 
                    SET accepted_quantity = ?, rejection_reason = ?, quantity = ? 
                    WHERE id = ? AND document_id = ?
                `,
                // Note: quantity is updated to accepted_quantity so correct stock is eventually moved
                params: [
                    item.accepted_quantity,
                    item.rejection_reason || null,
                    item.accepted_quantity,
                    item.id,
                    documentId
                ]
            });
        }

        // Update Document Status
        statements.push({
            sql: `
                UPDATE documents 
                SET status = 'approved', 
                    fulfillment_status = 'fulfilled',
                    approved_by = ?,
                    approved_at = ?,
                    updated_at = ?
                WHERE id = ?
            `,
            params: [userId, now, now, documentId]
        });

        const result = await this.executor.batch(statements);
        return result.success;
    }

    /**
     * Branch: Confirm receipt of factory order (Updates Stock)
     * This moves the document to 'posted' and creates inventory movements
     */
    async confirmFactoryReceipt(
        document: Document & { items: DocumentItem[] },
        userId: string
    ): Promise<boolean> {
        const now = new Date().toISOString();
        const statements = [];

        // 1. Update Document Status
        statements.push({
            sql: `UPDATE documents SET status = 'posted', posted_at = ?, updated_at = ? WHERE id = ?`,
            params: [now, now, document.id]
        });

        // 2. Create Inventory Movements
        // For Factory Request (Receiving items at branch) -> 'in' movement
        for (const item of document.items) {
            const quantity = item.accepted_quantity ?? item.quantity;
            if (quantity > 0) {
                statements.push({
                    sql: `
                        INSERT INTO inventory_movements (
                            id, product_id, branch_id, movement_type, 
                            quantity, reference_id, reference_type, 
                            notes, created_by, created_at
                        ) VALUES (?, ?, ?, 'in', ?, ?, 'transfer', ?, ?, ?)
                    `,
                    params: [
                        crypto.randomUUID(),
                        item.product_id,
                        document.branch_id,
                        quantity,
                        document.id,
                        'Factory Order Confirmation',
                        userId,
                        now
                    ]
                });

                // 3. Update Product Stock (Denormalized)
                statements.push({
                    sql: `UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?`,
                    params: [quantity, item.product_id]
                });
            }
        }

        const result = await this.executor.batch(statements);
        return result.success;
    }

    /**
     * Delete document (and items)
     */
    async delete(id: string): Promise<boolean> {
        const statements = [
            { sql: `DELETE FROM document_items WHERE document_id = ?`, params: [id] },
            { sql: `DELETE FROM documents WHERE id = ?`, params: [id] }
        ];

        const result = await this.executor.batch(statements);
        return result.success;
    }

    /**
     * Find documents with filters
     */
    async find(filters: {
        branch_id?: string;
        document_type?: string;
        status?: string;
        limit?: number;
        offset?: number;
    } = {}): Promise<{ documents: Document[], total: number }> {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.branch_id) {
            conditions.push('branch_id = ?');
            params.push(filters.branch_id);
        }
        if (filters.document_type) {
            conditions.push('document_type = ?');
            params.push(filters.document_type);
        }
        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Get total count
        const countResult = await this.executor.queryOne<{ count: number }>(
            `SELECT COUNT(*) as count FROM documents ${whereClause}`,
            params
        );
        const total = countResult?.count || 0;

        // Get documents
        const limit = filters.limit || 50;
        const offset = filters.offset || 0;

        const { rows: documents } = await this.executor.query<Document>(
            `SELECT * FROM documents ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        return { documents, total };
    }

    /**
     * Update document status
     */
    async updateStatus(
        id: string,
        status: string,
        userId: string,
        timestamp: string
    ): Promise<boolean> {
        // Build dynamic update based on status transition if needed
        // For now, simple update
        const result = await this.executor.execute(
            `UPDATE documents SET status = ?, updated_at = ? WHERE id = ?`,
            [status, timestamp, id]
        );
        return result.success;
    }
}

let instance: DocumentsRepository | null = null;

export function getDocumentsRepository(): DocumentsRepository {
    if (!instance) {
        instance = new DocumentsRepository();
    }
    return instance;
}
