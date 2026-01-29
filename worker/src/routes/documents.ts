/**
 * Documents Routes
 * 
 * HTTP endpoints for document operations (transfers, returns, waste, etc.)
 * SQL-First Implementation
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog } from '../middleware';
import { initSQLExecutor, getSQLExecutor } from '../db/sql/executor';
import { getDocumentsRepository } from '../repositories/documents.repository';
import * as shiftService from '../services/shifts';
import { z } from 'zod';

// Validation Schemas
const documentItemSchema = z.object({
    product_id: z.string().min(1),
    quantity: z.number().positive(),
    unit_price: z.number().nonnegative(),
    notes: z.string().optional(),
});

const createDocumentSchema = z.object({
    document_type: z.enum(['transfer', 'return', 'waste', 'invoice', 'receipt', 'expense', 'factory_order', 'warehouse_request', 'other']),
    document_date: z.string().or(z.date()).transform(val => new Date(val)),
    branch_id: z.string().min(1),
    destination_branch_id: z.string().optional(),
    title: z.string().optional(),
    notes: z.string().optional(),
    external_reference: z.string().optional(),
    payment_method: z.enum(['cash', 'bank_transfer', 'check', 'credit']).optional(),
    supplier_id: z.string().optional(),
    items: z.array(documentItemSchema).optional().default([]), // Allow empty initially
    total_amount: z.number().optional() // Allow explicit total for non-item docs
});


/**
 * Register document routes
 */
export function registerDocumentRoutes(router: Router): void {
    // List documents
    router.get('/api/documents', requirePermission('documents.read')(async (request: AuthenticatedRequest, env: Env) => {
        try {
            initSQLExecutor(env.DB);
            const repo = getDocumentsRepository();
            const url = new URL(request.url);

            const filters = {
                branch_id: url.searchParams.get('branch_id') || undefined,
                document_type: url.searchParams.get('document_type') || undefined,
                status: url.searchParams.get('status') || undefined,
                limit: parseInt(url.searchParams.get('limit') || '50', 10),
                page: parseInt(url.searchParams.get('page') || '1', 10)
            };
            const offset = (filters.page - 1) * filters.limit;

            const { documents, total } = await repo.find({ ...filters, offset });

            return successResponse(documents, {
                page: filters.page,
                limit: filters.limit,
                total
            });
        } catch (error) {
            console.error('Error listing documents:', error);
            return ErrorResponses.internalError('Failed to list documents');
        }
    }));

    // Get document by ID
    router.get('/api/documents/:id', requirePermission('documents.read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
            initSQLExecutor(env.DB);
            const repo = getDocumentsRepository();
            const id = params?.id;
            if (!id) return ErrorResponses.badRequest('Missing document ID');

            const document = await repo.getById(id);
            if (!document) return ErrorResponses.notFound('Document');

            return successResponse(document);
        } catch (error) {
            console.error('Error getting document:', error);
            return ErrorResponses.internalError('Failed to get document');
        }
    }));

    // Create document
    router.post('/api/documents', requirePermission('documents.write')(
        auditLog('document', 'create')(async (request: AuthenticatedRequest, env: Env) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getDocumentsRepository();
                const body = await request.json();

                const validation = createDocumentSchema.safeParse(body);
                if (!validation.success) {
                    return ErrorResponses.badRequest('Invalid document data', validation.error.format());
                }

                const data = validation.data;
                const itemsRequest = data.items || [];

                // BUSINESS LOGIC: Enforce Items for Inventory Types
                const inventoryTypes = ['transfer', 'waste', 'return', 'factory_order', 'warehouse_request'];
                if (inventoryTypes.includes(data.document_type) && itemsRequest.length === 0) {
                    return ErrorResponses.badRequest(`Document type '${data.document_type}' requires at least one item.`);
                }

                // Calculate Totals
                let totalAmount = 0;
                if (itemsRequest.length > 0) {
                    totalAmount = itemsRequest.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
                } else if (data.total_amount !== undefined) {
                    // Trust explicit amount only if no items (e.g. Expense)
                    totalAmount = data.total_amount;
                }

                // ==========================================
                // SHIFT LINKAGE ENFORCEMENT
                // ==========================================
                const activeShift = await shiftService.getActiveShift(env, data.branch_id);
                const financialTypes = ['expense', 'receipt', 'invoice']; // Invoice might be credit, but let's check
                const isFinancial = financialTypes.includes(data.document_type);

                // RULE: Financial Documents (Cash Flow) MUST have an open shift
                if (isFinancial && !activeShift) {
                    // Exception: Credit Invoices might be allowed without shift, but for now we enforce strictness for safety
                    if (data.payment_method === 'cash' || data.document_type === 'expense' || data.document_type === 'receipt') {
                        return ErrorResponses.badRequest('Cannot create financial records (Expense/Receipt/Cash Invoice) without an active shift. Please open a shift first.');
                    }
                }

                const docNumber = `DOC-${Date.now()}`; // Simplified numbering
                const userId = request.dbUserId;
                const documentId = crypto.randomUUID();

                if (!userId) {
                    return ErrorResponses.badRequest('User profile not found');
                }

                // Prepare Data
                const now = new Date();

                const newDoc = {
                    id: documentId,
                    document_number: docNumber,
                    document_type: data.document_type,
                    document_date: data.document_date, // Already a Date from Zod
                    branch_id: data.branch_id,
                    destination_branch_id: data.destination_branch_id || null,
                    notes: data.notes || null,
                    external_reference: data.external_reference || null,
                    payment_method: data.payment_method || null,
                    supplier_id: data.supplier_id || null,
                    total_amount: totalAmount,
                    status: 'draft' as const,
                    created_by: userId,
                    created_at: now,
                    updated_at: now,
                    approved_by: null,
                    approved_at: null,
                    posted_at: null,
                    // LINK SHIFT IF AVAILABLE
                    shift_id: activeShift ? activeShift.id : null
                };

                const newItems = itemsRequest.map(item => ({
                    id: crypto.randomUUID(),
                    document_id: documentId,
                    product_id: item.product_id,
                    quantity: item.quantity,
                    requested_quantity: item.quantity, // Initialize requested_quantity
                    unit_price: item.unit_price,
                    total_price: item.quantity * item.unit_price,
                    notes: item.notes || null,
                    created_at: now
                }));

                const createdDoc = await repo.create(newDoc, newItems);

                return createdResponse(createdDoc);
            } catch (error) {
                console.error('Error creating document:', error);
                return ErrorResponses.internalError('Failed to create document');
            }
        })
    ));

    // ============================================================================
    // V2 Workflow Actions
    // ============================================================================

    // Submit (Draft -> Submitted)
    router.put('/api/documents/:id/submit', requirePermission('documents.write')(
        auditLog('document', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            initSQLExecutor(env.DB);
            const repo = getDocumentsRepository();
            const id = params?.id;
            const userId = request.dbUserId;

            if (!id || !userId) return ErrorResponses.badRequest('Invalid request');

            const success = await repo.submitOrder(id, userId);
            return success ? successResponse({ success: true }) : ErrorResponses.badRequest('Failed to submit order');
        })
    ));

    // Approve (Submitted -> Approved)
    router.put('/api/documents/:id/approve', requirePermission('documents.write')(
        auditLog('document', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            initSQLExecutor(env.DB);
            const repo = getDocumentsRepository();
            const id = params?.id;
            const userId = request.dbUserId;
            const body = await request.json() as { items: { id: string; accepted_quantity: number }[] };

            if (!id || !userId || !body.items) return ErrorResponses.badRequest('Invalid request');

            const success = await repo.approveOrder(id, body.items, userId);
            return success ? successResponse({ success: true }) : ErrorResponses.badRequest('Failed to approve order');
        })
    ));

    // Dispatch (Approved -> Dispatched)
    router.put('/api/documents/:id/dispatch', requirePermission('documents.write')(
        auditLog('document', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            initSQLExecutor(env.DB);
            const repo = getDocumentsRepository();
            const id = params?.id;
            const userId = request.dbUserId;
            const body = await request.json() as { items: { id: string; dispatched_quantity: number }[] };

            if (!id || !userId || !body.items) return ErrorResponses.badRequest('Invalid request');

            // Need full document for dispatch logic
            const doc = await repo.getById(id);
            if (!doc) return ErrorResponses.notFound('Document');

            const success = await repo.dispatchOrder(doc, body.items, userId);
            return success ? successResponse({ success: true }) : ErrorResponses.badRequest('Failed to dispatch order');
        })
    ));

    // Receive (Dispatched -> Received/Discrepancy)
    router.put('/api/documents/:id/receive', requirePermission('documents.write')(
        auditLog('document', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            initSQLExecutor(env.DB);
            const repo = getDocumentsRepository();
            const id = params?.id;
            const userId = request.dbUserId;
            const body = await request.json() as { items: { id: string; received_quantity: number; notes?: string }[] };

            if (!id || !userId || !body.items) return ErrorResponses.badRequest('Invalid request');

            // Need full document for receive logic
            const doc = await repo.getById(id);
            if (!doc) return ErrorResponses.notFound('Document');

            const success = await repo.receiveOrder(doc, body.items, userId);
            return success ? successResponse({ success: true }) : ErrorResponses.badRequest('Failed to receive order');
        })
    ));

    // Get Discrepancies
    router.get('/api/documents/:id/discrepancies', requirePermission('documents.read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        initSQLExecutor(env.DB);
        const id = params?.id;
        if (!id) return ErrorResponses.badRequest('Invalid ID');

        const { rows } = await getSQLExecutor().query(
            `SELECT d.*, p.name as product_name 
             FROM document_discrepancies d
             JOIN document_items di ON d.document_item_id = di.id
             JOIN products p ON di.product_id = p.id
             WHERE d.document_id = ?`,
            [id]
        );
        return successResponse(rows);
    }));

    // Resolve Discrepancy
    router.put('/api/documents/discrepancies/:discrepancyId/resolve', requirePermission('documents.write')(
        auditLog('document', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            initSQLExecutor(env.DB);
            const repo = getDocumentsRepository();
            const discId = params?.discrepancyId;
            const userId = request.dbUserId;
            const body = await request.json() as { resolution_type: any; note?: string };

            if (!discId || !userId || !body.resolution_type) return ErrorResponses.badRequest('Invalid request');

            const success = await repo.resolveDiscrepancy(discId, body, userId);
            return success ? successResponse({ success: true }) : ErrorResponses.badRequest('Failed to resolve discrepancy');
        })
    ));

    // Close Document (Final)
    router.put('/api/documents/:id/close', requirePermission('documents.write')(
        auditLog('document', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            initSQLExecutor(env.DB);
            const repo = getDocumentsRepository();
            const id = params?.id;
            const userId = request.dbUserId;

            if (!id || !userId) return ErrorResponses.badRequest('Invalid request');

            const success = await repo.closeDocument(id, userId);
            return success ? successResponse({ success: true }) : ErrorResponses.badRequest('Failed to close document');
        })
    ));

    // Generic Status Update (Reject/Close/Archive)
    router.put('/api/documents/:id/status', requirePermission('documents.write')(
        auditLog('document', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            initSQLExecutor(env.DB);
            const repo = getDocumentsRepository();
            const id = params?.id;
            const userId = request.dbUserId;
            const body = await request.json() as { status: string };

            if (!id || !userId || !body.status) return ErrorResponses.badRequest('Invalid request');

            // Allow Rejection or Archival
            const allowed = ['rejected', 'archived', 'closed'];
            if (!allowed.includes(body.status)) {
                return ErrorResponses.badRequest('Invalid status transition. Use workflow actions for Submit/Approve/Dispatch/Receive.');
            }

            const success = await repo.updateStatus(id, body.status, userId);
            return success ? successResponse({ success: true }) : ErrorResponses.badRequest('Failed to update status');
        })
    ));

    // Update items (DRAFT ONLY)
    router.put('/api/documents/:id/items', requirePermission('documents.write')(
        auditLog('document', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const id = params?.id;
                const body = await request.json() as { items: { id: string, quantity: number }[] };

                if (!id || !body.items || !Array.isArray(body.items)) return ErrorResponses.badRequest('Invalid items data');

                const { results: docs } = await env.DB.prepare('SELECT status FROM documents WHERE id = ?').bind(id).all();
                if (docs.length === 0) return ErrorResponses.notFound('Document');
                const doc = docs[0] as { status: string };

                // STRICT CHECK: Only Draft
                if (doc.status !== 'draft') {
                    return ErrorResponses.badRequest('Only draft documents can be edited. Use workflow actions.');
                }

                const stmt = env.DB.prepare(`
                    UPDATE document_items 
                    SET quantity = ?, requested_quantity = ?, total_price = (unit_price * ?) 
                    WHERE id = ? AND document_id = ?
                `);

                const batch = body.items.map(item =>
                    stmt.bind(item.quantity, item.quantity, item.quantity, item.id, id)
                );

                await env.DB.batch(batch);

                await env.DB.prepare(`
                    UPDATE documents SET total_amount = (SELECT SUM(total_price) FROM document_items WHERE document_id = ?) WHERE id = ?
                `).bind(id, id).run();

                return successResponse({ success: true });
            } catch (error) {
                console.error('Error updating document items:', error);
                return ErrorResponses.internalError('Failed to update items');
            }
        })
    ));

    // Delete document
    router.delete('/api/documents/:id', requirePermission('documents.delete')(
        auditLog('document', 'delete')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getDocumentsRepository();
                const id = params?.id;
                if (!id) return ErrorResponses.badRequest('Missing ID');

                const doc = await repo.getById(id);
                if (!doc) return ErrorResponses.notFound('Document');
                if (doc.status !== 'draft') return ErrorResponses.badRequest('Only draft documents can be deleted');

                const success = await repo.delete(id);

                return successResponse({ success });
            } catch (error) {
                console.error('Error deleting document:', error);
                return ErrorResponses.internalError('Failed to delete document');
            }
        })
    ));
}
