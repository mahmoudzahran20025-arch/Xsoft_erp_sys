
import { InventoryManager, InventoryMovementRequest } from '../services/inventory-manager';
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
            `SELECT i.*, p.name as product_name 
             FROM document_items i 
             LEFT JOIN products p ON i.product_id = p.id 
             WHERE i.document_id = ?`,
            [id]
        );

        return { ...document, items };
    }

    /**
     * Create document with items in transaction (DRAFT)
     */
    async create(
        document: NewDocument,
        items: NewDocumentItem[]
    ): Promise<Document> {
        const statements = [];
        const now = new Date().toISOString();

        // Insert Document
        statements.push({
            sql: `
                INSERT INTO documents (
                    id, document_number, document_type, document_date, 
                    branch_id, destination_branch_id, status, fulfillment_status,
                    total_amount, notes, created_by, created_at, updated_at,
                    current_authority, locked, has_discrepancy,
                    supplier_id, payment_method, external_reference
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?)
            `,
            params: [
                document.id,
                document.document_number,
                document.document_type,
                document.document_date instanceof Date
                    ? document.document_date.toISOString().split('T')[0]
                    : String(document.document_date).split('T')[0],
                document.branch_id,
                document.destination_branch_id || null,
                'draft',
                'pending',
                document.total_amount || 0,
                document.notes || null,
                document.created_by,
                now,
                now,
                'branch', // Initially owned by Branch
                document.supplier_id || null,
                document.payment_method || null,
                document.external_reference || null
            ]
        });

        // Insert Items
        for (const item of items) {
            statements.push({
                sql: `
                    INSERT INTO document_items (
                        id, document_id, product_id, quantity, 
                        unit_price, total_price, notes,
                        requested_quantity, line_status,
                        created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ok', ?)
                `,
                params: [
                    item.id,
                    item.document_id,
                    item.product_id,
                    item.quantity,
                    item.unit_price,
                    item.total_price,
                    item.notes || null,
                    item.quantity, // Setup requested_quantity = original quantity
                    now
                ]
            });
        }

        // Audit Log: CREATE
        statements.push(this.createAuditLogStmt(document.id!, 'submit', null, 'draft', document.created_by, 'branch', { action: 'create_draft' }));

        const result = await this.executor.batch(statements);

        if (!result.success) {
            throw new Error(result.error || 'Failed to create document');
        }

        return document as Document;
    }

    /**
     * STEP 1: Submit Order (Draft -> Submitted)
     * Authority: Branch -> Factory
     */
    async submitOrder(documentId: string, userId: string): Promise<boolean> {
        const now = new Date().toISOString();
        const statements = [];

        statements.push({
            sql: `UPDATE documents SET status = 'submitted', current_authority = 'factory', updated_at = ? WHERE id = ? AND status = 'draft'`,
            params: [now, documentId]
        });

        statements.push(this.createAuditLogStmt(documentId, 'submit', 'draft', 'submitted', userId, 'branch'));

        return (await this.executor.batch(statements)).success;
    }

    /**
     * STEP 2: Approve Order
     * Authority: Factory -> Factory (Ready to Dispatch)
     * Action: Sets accepted_quantity
     */
    async approveOrder(
        documentId: string,
        items: { id: string; accepted_quantity: number }[],
        userId: string
    ): Promise<boolean> {
        const now = new Date().toISOString();
        const statements = [];

        // Update Items (Golden Rule: Set accepted_quantity)
        for (const item of items) {
            statements.push({
                sql: `UPDATE document_items SET accepted_quantity = ? WHERE id = ? AND document_id = ?`,
                params: [item.accepted_quantity, item.id, documentId]
            });
        }

        // Update Document
        statements.push({
            sql: `UPDATE documents SET status = 'approved', approved_by = ?, approved_at = ?, updated_at = ? WHERE id = ?`,
            params: [userId, now, now, documentId]
        });

        statements.push(this.createAuditLogStmt(documentId, 'approve', 'submitted', 'approved', userId, 'factory'));

        return (await this.executor.batch(statements)).success;
    }

    /**
     * STEP 3: Dispatch Order
     * Authority: Factory -> Branch
     * Action: Sets dispatched_quantity AND Triggers Source Inventory Deduction
     */
    async dispatchOrder(
        document: Document & { items: DocumentItem[] },
        items: { id: string; dispatched_quantity: number }[],
        userId: string
    ): Promise<boolean> {
        const now = new Date().toISOString();
        const statements = [];

        // 1. Update Items (Golden Rule: Set dispatched_quantity)
        for (const item of items) {
            statements.push({
                sql: `UPDATE document_items SET dispatched_quantity = ? WHERE id = ? AND document_id = ?`,
                params: [item.dispatched_quantity, item.id, document.id]
            });
        }

        // 2. Prepare Inventory Movements (OUT from Factory/Source)
        // Note: In V2, 'transfer_out' from legacy factory context or source branch
        const movements: InventoryMovementRequest[] = items.map(inputItem => {
            const docItem = document.items.find(i => i.id === inputItem.id);
            if (!docItem) return null;

            return {
                id: crypto.randomUUID(),
                product_id: docItem.product_id,
                branch_id: document.destination_branch_id || 'FACTORY_DEFAULT', // needs robust handling
                movement_type: 'transfer_out',
                quantity: -Math.abs(inputItem.dispatched_quantity), // NEGATIVE for Out
                reference_id: document.id,
                reference_type: 'document',
                notes: `Dispatch Doc #${document.document_number}`,
                created_by: userId,
                created_at: now
            };
        }).filter(Boolean) as InventoryMovementRequest[];

        if (movements.length > 0) {
            await InventoryManager.processBatch(movements, {
                eventType: 'delivery',
                createdBy: userId,
                metadata: { documentId: document.id, stage: 'dispatch' }
            });
        }

        // 3. Update Document
        statements.push({
            sql: `UPDATE documents SET status = 'dispatched', current_authority = 'branch', updated_at = ? WHERE id = ?`,
            params: [now, document.id]
        });

        statements.push(this.createAuditLogStmt(document.id, 'dispatch', 'approved', 'dispatched', userId, 'factory'));

        return (await this.executor.batch(statements)).success;
    }

    /**
     * STEP 4: Receive Order (Process Discrepancies)
     * Authority: Branch -> (Closed OR Ops Manager)
     * Action: Sets received_quantity, Locks if clean, creates Discrepancy if not
     */
    /**
     * STEP 4: Receive Order (Process Discrepancies)
     */
    async receiveOrder(
        document: Document & { items: DocumentItem[] },
        items: { id: string; received_quantity: number; notes?: string }[],
        userId: string
    ): Promise<boolean> {
        const now = new Date().toISOString();
        const statements = [];
        let hasActiveDiscrepancy = false;

        // Threshold constant (should ideally move to system settings)
        const AUTO_RESOLVE_THRESHOLD = 0.01;

        // 1. Update Items & Detect Discrepancies
        for (const inputItem of items) {
            const docItem = document.items.find(i => i.id === inputItem.id);
            if (!docItem) continue;

            const dispatched = docItem.dispatched_quantity || 0;
            const diff = inputItem.received_quantity - dispatched;
            const absDiff = Math.abs(diff);

            // Significant discrepancy check
            const isSignificant = absDiff > AUTO_RESOLVE_THRESHOLD;

            statements.push({
                sql: `UPDATE document_items SET received_quantity = ?, line_status = ? WHERE id = ?`,
                params: [inputItem.received_quantity, isSignificant ? 'discrepancy' : 'ok', inputItem.id]
            });

            if (isSignificant) {
                hasActiveDiscrepancy = true;
                const discrepancyId = crypto.randomUUID();
                statements.push({
                    sql: `INSERT INTO document_discrepancies (id, document_id, document_item_id, expected_qty, actual_qty, difference_qty, reason_code, reported_by, reported_at, resolved) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
                    params: [discrepancyId, document.id, docItem.id, dispatched, inputItem.received_quantity, diff, 'custom', userId, now]
                });
            }
        }

        // 2. Inventory Movements (IN to Branch)
        const movements: InventoryMovementRequest[] = items.map(inputItem => {
            const docItem = document.items.find(i => i.id === inputItem.id);
            if (!docItem) return null;

            return {
                id: crypto.randomUUID(),
                product_id: docItem.product_id,
                branch_id: document.branch_id,
                movement_type: 'transfer_in',
                quantity: Math.abs(inputItem.received_quantity),
                reference_id: document.id,
                reference_type: 'document',
                notes: `Receive Doc #${document.document_number}`,
                created_by: userId,
                created_at: now
            };
        }).filter(Boolean) as InventoryMovementRequest[];

        if (movements.length > 0) {
            await InventoryManager.processBatch(movements, {
                eventType: 'delivery',
                createdBy: userId,
                metadata: { documentId: document.id, stage: 'receive' }
            });
        }

        // 3. Update Status
        const newStatus = hasActiveDiscrepancy ? 'discrepancy' : 'closed';
        const newAuthority = hasActiveDiscrepancy ? 'ops_manager' : 'branch';
        const isLocked = !hasActiveDiscrepancy;

        statements.push({
            sql: `UPDATE documents SET status = ?, current_authority = ?, has_discrepancy = ?, locked = ?, updated_at = ? WHERE id = ?`,
            params: [newStatus, newAuthority, hasActiveDiscrepancy ? 1 : 0, isLocked ? 1 : 0, now, document.id]
        });

        statements.push(this.createAuditLogStmt(document.id, 'receive', 'dispatched', newStatus, userId, 'branch'));

        return (await this.executor.batch(statements)).success;
    }

    /**
     * STEP 5: Reconcile Discrepancy
     */
    async resolveDiscrepancy(
        discrepancyId: string,
        resolution: {
            resolution_type: 'waste' | 'adjustment' | 'supplier_claim' | 'ignore';
            note?: string;
        },
        userId: string
    ): Promise<boolean> {
        const now = new Date().toISOString();
        const statements = [];

        // 1. Get Discrepancy
        const discrepancy = await this.executor.queryOne<any>(
            `SELECT * FROM document_discrepancies WHERE id = ?`,
            [discrepancyId]
        );
        if (!discrepancy) throw new Error('Discrepancy not found');

        // 2. Update Discrepancy
        statements.push({
            sql: `UPDATE document_discrepancies SET resolution_type = ?, note = ?, resolved = 1, resolved_by = ?, resolved_at = ? WHERE id = ?`,
            params: [resolution.resolution_type, resolution.note || null, userId, now, discrepancyId]
        });

        // 3. Audit Log
        statements.push(this.createAuditLogStmt(discrepancy.document_id, 'reconcile', 'discrepancy', 'discrepancy', userId, 'ops_manager', { discrepancyId, ...resolution }));

        // 4. Check Document
        const remaining = await this.executor.queryOne<{ count: number }>(
            `SELECT COUNT(*) as count FROM document_discrepancies WHERE document_id = ? AND resolved = 0 AND id != ?`,
            [discrepancy.document_id, discrepancyId]
        );

        if (remaining?.count === 0) {
            statements.push({
                sql: `UPDATE documents SET status = 'reconciled', updated_at = ? WHERE id = ?`,
                params: [now, discrepancy.document_id]
            });
        }

        return (await this.executor.batch(statements)).success;
    }

    /**
     * STEP 6: Final Closing
     */
    async closeDocument(documentId: string, userId: string): Promise<boolean> {
        const now = new Date().toISOString();
        const statements = [
            {
                sql: `UPDATE documents SET status = 'closed', locked = 1, updated_at = ? WHERE id = ?`,
                params: [now, documentId]
            },
            this.createAuditLogStmt(documentId, 'close', null, 'closed', userId, 'system')
        ];

        return (await this.executor.batch(statements)).success;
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
     * Generic Status Update (Legacy support / Admin bypass)
     */
    async updateStatus(documentId: string, status: string, userId: string): Promise<boolean> {
        const now = new Date().toISOString();
        const statements = [
            {
                sql: `UPDATE documents SET status = ?, updated_at = ? WHERE id = ?`,
                params: [status, now, documentId]
            },
            this.createAuditLogStmt(documentId, 'update', null, status, userId, 'admin')
        ];
        return (await this.executor.batch(statements)).success;
    }

    /**
     * Helper: Generate Audit Log SQL Statement
     */
    private createAuditLogStmt(docId: string, action: string, from: string | null, to: string, userId: string, role: string, snap?: any) {
        return {
            sql: `INSERT INTO document_audit_log (id, document_id, action, from_status, to_status, performed_by, performed_by_role, performed_at, snapshot) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            params: [
                crypto.randomUUID(),
                docId,
                action,
                from,
                to,
                userId,
                role,
                new Date().toISOString(),
                JSON.stringify(snap || {})
            ]
        };
    }
}

let instance: DocumentsRepository | null = null;

export function getDocumentsRepository(): DocumentsRepository {
    if (!instance) {
        instance = new DocumentsRepository();
    }
    return instance;
}
