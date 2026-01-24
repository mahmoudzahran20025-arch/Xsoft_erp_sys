/**
 * SQL Queries Index
 * 
 * Central export for all SQL query modules.
 * Import from here, not individual files.
 */

// Core executor
export {
    SQLExecutor,
    initSQLExecutor,
    getSQLExecutor,
    buildWhere,
    buildOrderBy,
    buildPagination,
} from './executor';
export type {
    QueryResult,
    ExecuteResult,
    TransactionResult
} from './executor';

// Table-specific queries
export { TASKS_QUERIES, buildTasksQuery } from './tasks-queries';
export { ATTENDANCE_QUERIES, buildAttendanceQuery, getWeekBounds } from './attendance-queries';

// Analytics & Reports
export {
    EMPLOYEE_ANALYTICS_QUERIES,
    getCurrentMonthRange,
    getLastNDaysRange,
    calculatePerformanceGrade
} from './employee-analytics-queries';

// Notifications
export { NOTIFICATIONS_QUERIES } from './notifications-queries';

// Add more as they are created:
// export { USERS_QUERIES } from './users.sql';
// export { ATTENDANCE_QUERIES } from './attendance.sql';
// export { BRANCHES_QUERIES } from './branches.sql';
