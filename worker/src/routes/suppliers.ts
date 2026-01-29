/**
 * Suppliers Routes
 * 
 * HTTP endpoints for supplier management
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog } from '../middleware';
import { initSQLExecutor } from '../db/sql/executor';
import { getSuppliersRepository } from '../repositories/suppliers.repository';
import { z } from 'zod';

const createSupplierSchema = z.object({
    name: z.string().min(1),
    contact_person: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
    tax_id: z.string().optional(),
    address: z.string().optional(),
});

const updateSupplierSchema = createSupplierSchema.partial().extend({
    active: z.boolean().optional(),
});

export function registerSupplierRoutes(router: Router): void {
    // List suppliers
    router.get('/api/suppliers', requirePermission('documents.read')(async (request: AuthenticatedRequest, env: Env) => {
        try {
            initSQLExecutor(env.DB);
            const repo = getSuppliersRepository();
            const url = new URL(request.url);
            const activeOnly = url.searchParams.get('active_only') === 'true';

            const suppliers = await repo.findAll(activeOnly);
            return successResponse({ suppliers });
        } catch (error) {
            console.error('Error listing suppliers:', error);
            return ErrorResponses.internalError('Failed to list suppliers');
        }
    }));

    // Create supplier
    router.post('/api/suppliers', requirePermission('documents.write')(
        auditLog('supplier', 'create')(async (request: AuthenticatedRequest, env: Env) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getSuppliersRepository();
                const body = await request.json();

                const validation = createSupplierSchema.safeParse(body);
                if (!validation.success) {
                    return ErrorResponses.badRequest('Invalid data', validation.error.format());
                }

                const supplier = await repo.create({
                    ...validation.data,
                    active: true
                });

                return createdResponse(supplier);
            } catch (error) {
                console.error('Error creating supplier:', error);
                return ErrorResponses.internalError('Failed to create supplier');
            }
        })
    ));

    // Update supplier
    router.put('/api/suppliers/:id', requirePermission('documents.write')(
        auditLog('supplier', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getSuppliersRepository();
                const id = params?.id;
                const body = await request.json();

                if (!id) return ErrorResponses.badRequest('Missing ID');

                const validation = updateSupplierSchema.safeParse(body);
                if (!validation.success) {
                    return ErrorResponses.badRequest('Invalid data', validation.error.format());
                }

                const success = await repo.update(id, validation.data);
                return success ? successResponse({ success: true }) : ErrorResponses.notFound('Supplier');
            } catch (error) {
                console.error('Error updating supplier:', error);
                return ErrorResponses.internalError('Failed to update supplier');
            }
        })
    ));
}
