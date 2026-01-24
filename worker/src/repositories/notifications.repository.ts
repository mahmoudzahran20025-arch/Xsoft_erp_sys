/**
 * Notifications Repository
 * 
 * SQL-First Architecture: All notification data access through this repository
 */

import { getSQLExecutor, SQLExecutor } from '../db/sql/executor';
import { NOTIFICATIONS_QUERIES } from '../db/sql/notifications-queries';

// ============================================================================
// TYPES
// ============================================================================

export interface Notification {
    id: string;
    user_id: string;
    notification_type: 'approval_required' | 'variance_alert' | 'low_stock' | 'task_assigned' | 'shift_variance';
    title: string;
    message: string;
    related_entity_type: string | null;
    related_entity_id: string | null;
    is_read: boolean;
    read_at: string | null;
    created_at: string;
}

export interface CreateNotificationInput {
    user_id: string;
    notification_type: Notification['notification_type'];
    title: string;
    message: string;
    related_entity_type?: string;
    related_entity_id?: string;
}

// ============================================================================
// REPOSITORY CLASS
// ============================================================================

export class NotificationsRepository {
    private sql: SQLExecutor;

    constructor() {
        this.sql = getSQLExecutor();
    }

    // --------------------------------------------------------------------------
    // READ OPERATIONS
    // --------------------------------------------------------------------------

    async findById(id: string): Promise<Notification | null> {
        return this.sql.queryOne<Notification>(NOTIFICATIONS_QUERIES.findById, [id]);
    }

    async findByUserId(userId: string, limit: number = 50): Promise<{
        notifications: Notification[];
        aggregations: { total: number; unread: number };
    }> {
        const result = await this.sql.query<Notification>(
            NOTIFICATIONS_QUERIES.findByUserId,
            [userId, limit]
        );

        const unreadResult = await this.sql.queryOne<{ count: number }>(
            NOTIFICATIONS_QUERIES.countUnread,
            [userId]
        );

        return {
            notifications: result.rows,
            aggregations: {
                total: result.rows.length,
                unread: unreadResult?.count || 0,
            },
        };
    }

    // --------------------------------------------------------------------------
    // WRITE OPERATIONS
    // --------------------------------------------------------------------------

    async create(input: CreateNotificationInput): Promise<Notification> {
        const id = SQLExecutor.uuid();
        const now = SQLExecutor.now();

        await this.sql.execute(NOTIFICATIONS_QUERIES.insert, [
            id,
            input.user_id,
            input.notification_type,
            input.title,
            input.message,
            input.related_entity_type || null,
            input.related_entity_id || null,
            now,
        ]);

        const notification = await this.findById(id);
        if (!notification) throw new Error('Failed to create notification');
        return notification;
    }

    async markAsRead(id: string): Promise<boolean> {
        const now = SQLExecutor.now();
        const result = await this.sql.execute(NOTIFICATIONS_QUERIES.markAsRead, [now, id]);
        return result.changes > 0;
    }

    async markAllAsRead(userId: string): Promise<number> {
        const now = SQLExecutor.now();
        const result = await this.sql.execute(NOTIFICATIONS_QUERIES.markAllAsRead, [now, userId]);
        return result.changes;
    }

    async delete(id: string): Promise<boolean> {
        const result = await this.sql.execute(NOTIFICATIONS_QUERIES.deleteById, [id]);
        return result.changes > 0;
    }

    async deleteAllForUser(userId: string): Promise<number> {
        const result = await this.sql.execute(NOTIFICATIONS_QUERIES.deleteAllForUser, [userId]);
        return result.changes;
    }
}

// ============================================================================
// SINGLETON
// ============================================================================

let repoInstance: NotificationsRepository | null = null;

export function getNotificationsRepository(): NotificationsRepository {
    if (!repoInstance) {
        repoInstance = new NotificationsRepository();
    }
    return repoInstance;
}
