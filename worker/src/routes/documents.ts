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
import { initSQLExecutor } from '../db/sql/executor';
import { getDocumentsRepository } from '../repositories/documents.repository';
import { z } from 'zod';

// Validation Schemas
const documentItemSchema = z.object({
    product_id: z.string().min(1),
    quantity: z.number().positive(),
    unit_price: z.number().nonnegative(),
    notes: z.string().optional(),
});

const createDocumentSchema = z.object({
    document_type: z.enum(['transfer', 'return', 'waste', 'invoice', 'receipt', 'other']),
    document_date: z.string().or(z.date()).transform(val => new Date(val)),
    branch_id: z.string().min(1),
    destination_branch_id: z.string().optional(),
    title: z.string().optional(),
    notes: z.string().optional(),
    items: z.array(documentItemSchema).min(1),
});

const updateStatusSchema = z.object({
    status: z.enum(['draft', 'pending', 'approved', 'posted', 'rejected', 'archived']),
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
                const totalAmount = data.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
                const docNumber = `DOC-${Date.now()}`; // Simplified numbering
                const userId = request.dbUserId;
                const documentId = crypto.randomUUID();

                if (!userId) {
                    return ErrorResponses.badRequest('User profile not found');
                }

                const now = new Date().toISOString();

                // 1. Validate User Exists (FK: created_by -> users.id)
                // request.dbUserId is set by auth middleware, but let's double check it points to a real user
                // especially if sync is lagging
                const { results: userExists } = await env.DB.prepare('SELECT 1 FROM users WHERE id = ?').bind(userId).all();
                if (userExists.length === 0) {
                    return ErrorResponses.badRequest(`Current user profile not found (ID: ${userId}). Please ensure your account is synced.`);
                }

                // 2. Validate Branch Exists (FK: branch_id -> branches.id)
                const { results: branchExists } = await env.DB.prepare('SELECT 1 FROM branches WHERE id = ?').bind(data.branch_id).all();
                if (branchExists.length === 0) {
                    return ErrorResponses.badRequest('Invalid branch_id: Branch not found');
                }

                if (data.destination_branch_id) {
                    const { results: destExists } = await env.DB.prepare('SELECT 1 FROM branches WHERE id = ?').bind(data.destination_branch_id).all();
                    if (destExists.length === 0) {
                        return ErrorResponses.badRequest('Invalid destination_branch_id: Branch not found');
                    }
                }

                // 3. Validate Products Exist (FK: product_id -> products.id)
                // Check all item product IDs in one go
                const productIds = [...new Set(data.items.map(i => i.product_id))];
                if (productIds.length > 0) {
                    // Create placeholders like ?,?,?
                    const placeholders = productIds.map(() => '?').join(',');
                    const { results: foundProducts } = await env.DB.prepare(
                        `SELECT id FROM products WHERE id IN (${placeholders})`
                    ).bind(...productIds).all();

                    const foundIds = new Set(foundProducts.map(p => p.id as string));
                    const missingIds = productIds.filter(id => !foundIds.has(id));

                    if (missingIds.length > 0) {
                        return ErrorResponses.badRequest(`Invalid product_ids: The following products do not exist: ${missingIds.join(', ')}`);
                    }
                }

                // Prepare Data
                const newDoc = {
                    id: documentId,
                    document_number: docNumber,
                    document_type: data.document_type,
                    document_date: data.document_date.toISOString(),
                    branch_id: data.branch_id,
                    destination_branch_id: data.destination_branch_id || null,
                    notes: data.notes || null,
                    total_amount: totalAmount,
                    status: 'draft' as const,
                    created_by: userId,
                    created_at: now,
                    updated_at: now,
                    approved_by: null,
                    approved_at: null,
                    posted_at: null
                };

                const newItems = data.items.map(item => ({
                    id: crypto.randomUUID(),
                    document_id: documentId,
                    product_id: item.product_id,
                    quantity: item.quantity,
                    unit_price: item.unit_price,
                    total_price: item.quantity * item.unit_price,
                    notes: item.notes || null
                }));

                const createdDoc = await repo.create(newDoc, newItems);

                return createdResponse(createdDoc);
            } catch (error) {
                console.error('Error creating document:', error);
                return ErrorResponses.internalError('Failed to create document');
            }
        })
    ));

    // Update status
    router.put('/api/documents/:id/status', requirePermission('documents.write')(
        auditLog('document', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getDocumentsRepository();
                const id = params?.id;
                const body = await request.json();
                const userId = request.dbUserId;

                const validation = updateStatusSchema.safeParse(body);
                if (!validation.success) return ErrorResponses.badRequest('Invalid status');

                const success = await repo.updateStatus(id!, validation.data.status, userId, new Date().toISOString());

                if (!success) return ErrorResponses.notFound('Document or update failed');

                return successResponse({ success: true, status: validation.data.status });
            } catch (error) {
                console.error('Error updating document status:', error);
                return ErrorResponses.internalError('Failed to update status');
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
