/**
 * Notifications Routes
 * Requirements: User notifications CRUD
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { getDbInstance, schema } from '../db';
import { successResponse, ErrorResponses } from '../utils/response';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { eq, desc } from 'drizzle-orm';

export function registerNotificationRoutes(router: Router) {
    /**
     * GET /api/notifications/user/:userId
     * Get notifications for a specific user
     */
    router.get('/api/notifications/user/:userId', requireAuth(
        async (request: AuthenticatedRequest, _env: Env, params?: Record<string, string>) => {
            const userId = params?.userId;

            if (!userId) {
                return ErrorResponses.badRequest('User ID is required');
            }

            // Users can only view their own notifications unless Admin
            if (request.userId !== userId && request.role !== 'Admin') {
                return ErrorResponses.forbidden();
            }

            const db = getDbInstance();

            const notifications = await db
                .select()
                .from(schema.notifications)
                .where(eq(schema.notifications.user_id, userId))
                .orderBy(desc(schema.notifications.created_at))
                .limit(50);

            const unreadCount = notifications.filter(n => !n.is_read).length;

            return successResponse(notifications, undefined, {
                total: notifications.length,
                unread: unreadCount,
            });
        }
    ));

    /**
     * POST /api/notifications/create
     * Create a new notification
     */
    router.post('/api/notifications/create', requireAuth(
        async (request: AuthenticatedRequest, _env: Env) => {
            const body = await request.json() as any;

            if (!body.user_id || !body.title || !body.message) {
                return ErrorResponses.badRequest('user_id, title, and message are required');
            }

            const db = getDbInstance();

            const notification = await db.insert(schema.notifications).values({
                user_id: body.user_id,
                notification_type: body.notification_type || 'task_assigned',
                title: body.title,
                message: body.message,
                related_entity_type: body.related_entity_type || null,
                related_entity_id: body.related_entity_id || null,
                is_read: false,
            }).returning();

            return successResponse(notification[0]);
        }
    ));

    /**
     * POST /api/notifications/:id/read
     * Mark notification as read
     */
    router.post('/api/notifications/:id/read', requireAuth(
        async (request: AuthenticatedRequest, _env: Env, params?: Record<string, string>) => {
            const notificationId = params?.id;

            if (!notificationId) {
                return ErrorResponses.badRequest('Notification ID is required');
            }

            const db = getDbInstance();

            // Verify ownership
            const existing = await db
                .select()
                .from(schema.notifications)
                .where(eq(schema.notifications.id, notificationId))
                .limit(1);

            if (existing.length === 0) {
                return ErrorResponses.notFound('Notification');
            }

            if (existing[0].user_id !== request.userId && request.role !== 'Admin') {
                return ErrorResponses.forbidden();
            }

            await db
                .update(schema.notifications)
                .set({ is_read: true, read_at: new Date() })
                .where(eq(schema.notifications.id, notificationId));

            return successResponse({ success: true });
        }
    ));

    /**
     * DELETE /api/notifications/:id
     * Delete a notification
     */
    router.delete('/api/notifications/:id', requireAuth(
        async (request: AuthenticatedRequest, _env: Env, params?: Record<string, string>) => {
            const notificationId = params?.id;

            if (!notificationId) {
                return ErrorResponses.badRequest('Notification ID is required');
            }

            const db = getDbInstance();

            // Verify ownership
            const existing = await db
                .select()
                .from(schema.notifications)
                .where(eq(schema.notifications.id, notificationId))
                .limit(1);

            if (existing.length === 0) {
                return ErrorResponses.notFound('Notification');
            }

            if (existing[0].user_id !== request.userId && request.role !== 'Admin') {
                return ErrorResponses.forbidden();
            }

            await db
                .delete(schema.notifications)
                .where(eq(schema.notifications.id, notificationId));

            return successResponse({ success: true });
        }
    ));

    /**
     * POST /api/notifications/user/:userId/read-all
     * Mark all notifications as read for a user
     */
    router.post('/api/notifications/user/:userId/read-all', requireAuth(
        async (request: AuthenticatedRequest, _env: Env, params?: Record<string, string>) => {
            const userId = params?.userId;

            if (!userId) {
                return ErrorResponses.badRequest('User ID is required');
            }

            if (request.userId !== userId && request.role !== 'Admin') {
                return ErrorResponses.forbidden();
            }

            const db = getDbInstance();

            await db
                .update(schema.notifications)
                .set({ is_read: true, read_at: new Date() })
                .where(eq(schema.notifications.user_id, userId));

            return successResponse({ success: true });
        }
    ));

    /**
     * DELETE /api/notifications/user/:userId/clear-all
     * Delete all notifications for a user
     */
    router.delete('/api/notifications/user/:userId/clear-all', requireAuth(
        async (request: AuthenticatedRequest, _env: Env, params?: Record<string, string>) => {
            const userId = params?.userId;

            if (!userId) {
                return ErrorResponses.badRequest('User ID is required');
            }

            if (request.userId !== userId && request.role !== 'Admin') {
                return ErrorResponses.forbidden();
            }

            const db = getDbInstance();

            await db
                .delete(schema.notifications)
                .where(eq(schema.notifications.user_id, userId));

            return successResponse({ success: true });
        }
    ));
}
