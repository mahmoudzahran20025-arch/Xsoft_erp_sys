/**
 * Notifications SQL Queries
 * 
 * SQL-First Architecture: All notification queries defined here
 */

export const NOTIFICATIONS_QUERIES = {
    // Find by ID
    findById: `
        SELECT 
            id, user_id, notification_type, title, message,
            related_entity_type, related_entity_id, is_read, read_at, created_at
        FROM notifications
        WHERE id = ?
    `,

    // Find by user ID (with limit)
    findByUserId: `
        SELECT 
            id, user_id, notification_type, title, message,
            related_entity_type, related_entity_id, is_read, read_at, created_at
        FROM notifications
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT ?
    `,

    // Count unread for user
    countUnread: `
        SELECT COUNT(*) as count
        FROM notifications
        WHERE user_id = ? AND is_read = 0
    `,

    // Insert new notification
    insert: `
        INSERT INTO notifications (
            id, user_id, notification_type, title, message,
            related_entity_type, related_entity_id, is_read, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
    `,

    // Mark as read
    markAsRead: `
        UPDATE notifications
        SET is_read = 1, read_at = ?
        WHERE id = ?
    `,

    // Mark all as read for user
    markAllAsRead: `
        UPDATE notifications
        SET is_read = 1, read_at = ?
        WHERE user_id = ? AND is_read = 0
    `,

    // Delete by ID
    deleteById: `
        DELETE FROM notifications
        WHERE id = ?
    `,

    // Delete all for user
    deleteAllForUser: `
        DELETE FROM notifications
        WHERE user_id = ?
    `,
};
