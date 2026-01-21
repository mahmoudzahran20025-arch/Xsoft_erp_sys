/**
 * Documents Routes
 * 
 * HTTP endpoints for document operations (transfers, returns, waste, etc.)
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog } from '../middleware';
import { getDbInstance, schema } from '../db';
import { eq, and, desc, sql } from 'drizzle-orm';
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
    router.get('/api/documents', requirePermission('documents.read')(async (request: AuthenticatedRequest, _env: Env) => {
        try {
            const db = getDbInstance();
            const url = new URL(request.url);

            const branchId = url.searchParams.get('branch_id');
            const type = url.searchParams.get('document_type');
            const status = url.searchParams.get('status');
            const limit = parseInt(url.searchParams.get('limit') || '50', 10);
            const page = parseInt(url.searchParams.get('page') || '1', 10);
            const offset = (page - 1) * limit;

            const conditions = [];
            if (branchId) conditions.push(eq(schema.documents.branch_id, branchId));
            if (type) conditions.push(eq(schema.documents.document_type, type as any));
            if (status) conditions.push(eq(schema.documents.status, status as any));

            const data = await db.select()
                .from(schema.documents)
                .where(and(...conditions))
                .limit(limit)
                .offset(offset)
                .orderBy(desc(schema.documents.created_at));

            // Get count
            const countResult = await db.select({ count: sql<number>`count(*)` })
                .from(schema.documents)
                .where(and(...conditions));

            return successResponse(data, {
                page,
                limit,
                total: countResult[0]?.count || 0
            });
        } catch (error) {
            console.error('Error listing documents:', error);
            return ErrorResponses.databaseError('Failed to list documents');
        }
    }));

    // Get document by ID
    router.get('/api/documents/:id', requirePermission('documents.read')(async (_request: AuthenticatedRequest, _env: Env, params?: Record<string, string>) => {
        try {
            const db = getDbInstance();
            const id = params?.id;
            if (!id) return ErrorResponses.badRequest('Missing document ID');

            const document = await db.select()
                .from(schema.documents)
                .where(eq(schema.documents.id, id))
                .get();

            if (!document) return ErrorResponses.notFound('Document');

            const items = await db.select()
                .from(schema.documentItems)
                .where(eq(schema.documentItems.document_id, id));

            return successResponse({ ...document, items });
        } catch (error) {
            console.error('Error getting document:', error);
            return ErrorResponses.databaseError('Failed to get document');
        }
    }));

    // Create document
    router.post('/api/documents', requirePermission('documents.write')(
        auditLog('document', 'create')(async (request: AuthenticatedRequest, _env: Env) => {
            try {
                const db = getDbInstance();
                const body = await request.json();

                const validation = createDocumentSchema.safeParse(body);
                if (!validation.success) {
                    return ErrorResponses.badRequest('Invalid document data', validation.error.format());
                }

                const data = validation.data;
                const totalAmount = data.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
                const docNumber = `DOC-${Date.now()}`;
                const userId = request.dbUserId;
                const documentId = crypto.randomUUID(); // Explicit ID for batching

                if (!userId) {
                    return ErrorResponses.badRequest('User profile not found. Please contact support.');
                }

                // Prepare batch statements
                const statements = [];

                // 1. Insert Document
                statements.push(
                    db.insert(schema.documents).values({
                        id: documentId,
                        document_number: docNumber,
                        document_type: data.document_type as any,
                        document_date: data.document_date.toISOString(),
                        branch_id: data.branch_id,
                        destination_branch_id: data.destination_branch_id,
                        notes: data.notes,
                        total_amount: totalAmount,
                        status: 'draft',
                        created_by: userId,
                    }).returning()
                );

                // 2. Insert Items
                if (data.items.length > 0) {
                    statements.push(
                        db.insert(schema.documentItems).values(
                            data.items.map(item => ({
                                id: crypto.randomUUID(), // Explicit ID for items too
                                document_id: documentId,
                                product_id: item.product_id,
                                quantity: item.quantity,
                                unit_price: item.unit_price,
                                total_price: item.quantity * item.unit_price,
                                notes: item.notes,
                            }))
                        )
                    );
                }

                // Execute Batch
                // Cast to any to avoid complex Drizzle tuple type issues with dynamic arrays
                const results = await db.batch(statements as any);
                const createdDoc = results[0].results[0];

                return createdResponse(createdDoc);
            } catch (error) {
                console.error('Error creating document:', error);
                return ErrorResponses.databaseError('Failed to create document');
            }
        })
    ));

    // Update status
    router.put('/api/documents/:id/status', requirePermission('documents.write')(
        auditLog('document', 'update')(async (request: AuthenticatedRequest, _env: Env, params?: Record<string, string>) => {
            try {
                const db = getDbInstance();
                const id = params?.id;
                const body = await request.json();

                const validation = updateStatusSchema.safeParse(body);
                if (!validation.success) return ErrorResponses.badRequest('Invalid status');

                const result = await db.update(schema.documents)
                    .set({ status: validation.data.status as any })
                    .where(eq(schema.documents.id, id!))
                    .returning()
                    .get();

                if (!result) return ErrorResponses.notFound('Document');

                return successResponse(result);
            } catch (error) {
                console.error('Error updating document status:', error);
                return ErrorResponses.databaseError('Failed to update status');
            }
        })
    ));

    // Delete document
    router.delete('/api/documents/:id', requirePermission('documents.delete')(
        auditLog('document', 'delete')(async (_request: AuthenticatedRequest, _env: Env, params?: Record<string, string>) => {
            try {
                const db = getDbInstance();
                const id = params?.id;
                if (!id) return ErrorResponses.badRequest('Missing ID');

                // Check status - only draft can be deleted
                const doc = await db.select().from(schema.documents).where(eq(schema.documents.id, id)).get();
                if (!doc) return ErrorResponses.notFound('Document');
                if (doc.status !== 'draft') return ErrorResponses.badRequest('Only draft documents can be deleted');

                // Delete items first
                await db.delete(schema.documentItems).where(eq(schema.documentItems.document_id, id));

                // Delete document
                await db.delete(schema.documents).where(eq(schema.documents.id, id));

                return successResponse({ success: true });
            } catch (error) {
                console.error('Error deleting document:', error);
                return ErrorResponses.databaseError('Failed to delete document');
            }
        })
    ));
}
