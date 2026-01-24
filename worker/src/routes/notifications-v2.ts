/**
 * Notifications Routes V2 - SQL-First Architecture
 *
 * HTTP endpoints for notifications.
 * Uses NotificationsRepository for data access (no Drizzle).
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requireAuth } from '../middleware';
import { initSQLExecutor } from '../db/sql/executor';
import { getNotificationsRepository } from '../repositories/notifications.repository';

export function registerNotificationRoutesV2(router: Router): void {

    /**
     * GET /api/notifications/user/:userId
     * Get notifications for a specific user
     */
    router.get('/api/notifications/user/:userId', requireAuth(
        async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getNotificationsRepository();
                const userId = params?.userId;

                if (!userId) {
                    return ErrorResponses.badRequest('User ID is required');
                }

                // Users can only view their own notifications unless Admin
                if (request.userId !== userId && request.role !== 'Admin') {
                    return ErrorResponses.forbidden();
                }

                const result = await repo.findByUserId(userId, 50);

                return successResponse(result.notifications, undefined, result.aggregations);
            } catch (error) {
                console.error('Error fetching notifications:', error);
                return ErrorResponses.databaseError('Failed to fetch notifications');
            }
        }
    ));

    /**
     * POST /api/notifications/create
     * Create a new notification
     */
    router.post('/api/notifications/create', requireAuth(
        async (request: AuthenticatedRequest, env: Env) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getNotificationsRepository();
                const body = await request.json() as any;

                if (!body.user_id || !body.title || !body.message) {
                    return ErrorResponses.badRequest('user_id, title, and message are required');
                }

                const notification = await repo.create({
                    user_id: body.user_id,
                    notification_type: body.notification_type || 'task_assigned',
                    title: body.title,
                    message: body.message,
                    related_entity_type: body.related_entity_type,
                    related_entity_id: body.related_entity_id,
                });

                return createdResponse(notification);
            } catch (error) {
                console.error('Error creating notification:', error);
                return ErrorResponses.databaseError('Failed to create notification');
            }
        }
    ));

    /**
     * POST /api/notifications/:id/read
     * Mark notification as read
     */
    router.post('/api/notifications/:id/read', requireAuth(
        async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getNotificationsRepository();
                const notificationId = params?.id;

                if (!notificationId) {
                    return ErrorResponses.badRequest('Notification ID is required');
                }

                // Verify ownership
                const existing = await repo.findById(notificationId);
                if (!existing) {
                    return ErrorResponses.notFound('Notification');
                }

                if (existing.user_id !== request.userId && request.role !== 'Admin') {
                    return ErrorResponses.forbidden();
                }

                await repo.markAsRead(notificationId);

                return successResponse({ success: true });
            } catch (error) {
                console.error('Error marking notification as read:', error);
                return ErrorResponses.databaseError('Failed to update notification');
            }
        }
    ));

    /**
     * DELETE /api/notifications/:id
     * Delete a notification
     */
    router.delete('/api/notifications/:id', requireAuth(
        async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getNotificationsRepository();
                const notificationId = params?.id;

                if (!notificationId) {
                    return ErrorResponses.badRequest('Notification ID is required');
                }

                // Verify ownership
                const existing = await repo.findById(notificationId);
                if (!existing) {
                    return ErrorResponses.notFound('Notification');
                }

                if (existing.user_id !== request.userId && request.role !== 'Admin') {
                    return ErrorResponses.forbidden();
                }

                await repo.delete(notificationId);

                return successResponse({ success: true });
            } catch (error) {
                console.error('Error deleting notification:', error);
                return ErrorResponses.databaseError('Failed to delete notification');
            }
        }
    ));

    /**
     * POST /api/notifications/user/:userId/read-all
     * Mark all notifications as read for a user
     */
    router.post('/api/notifications/user/:userId/read-all', requireAuth(
        async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getNotificationsRepository();
                const userId = params?.userId;

                if (!userId) {
                    return ErrorResponses.badRequest('User ID is required');
                }

                if (request.userId !== userId && request.role !== 'Admin') {
                    return ErrorResponses.forbidden();
                }

                await repo.markAllAsRead(userId);

                return successResponse({ success: true });
            } catch (error) {
                console.error('Error marking all notifications as read:', error);
                return ErrorResponses.databaseError('Failed to update notifications');
            }
        }
    ));

    /**
     * DELETE /api/notifications/user/:userId/clear-all
     * Delete all notifications for a user
     */
    router.delete('/api/notifications/user/:userId/clear-all', requireAuth(
        async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getNotificationsRepository();
                const userId = params?.userId;

                if (!userId) {
                    return ErrorResponses.badRequest('User ID is required');
                }

                if (request.userId !== userId && request.role !== 'Admin') {
                    return ErrorResponses.forbidden();
                }

                await repo.deleteAllForUser(userId);

                return successResponse({ success: true });
            } catch (error) {
                console.error('Error clearing notifications:', error);
                return ErrorResponses.databaseError('Failed to delete notifications');
            }
        }
    ));
}
