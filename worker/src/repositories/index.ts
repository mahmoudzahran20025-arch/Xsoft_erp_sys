/**
 * Repositories Index
 * 
 * Central export for all repository modules.
 * Import from here, not individual files.
 */

// Task Management
export { TasksRepository, getTasksRepository } from './tasks.repository';
export type { Task, CreateTaskInput, UpdateTaskInput, TaskFilters } from './tasks.repository';

// Employee Analytics
export { EmployeeAnalyticsRepository, getEmployeeAnalyticsRepository } from './employee-analytics.repository';

// Attendance
export { AttendanceRepository, getAttendanceRepository } from './attendance.repository';
export type { AttendanceRecord, CreateAttendanceInput } from './attendance.repository';

// Users
export { UsersRepository, getUsersRepository } from './users.repository';
export type { User, CreateUserInput, UpdateUserInput } from './users.repository';

// Branches
export { BranchesRepository, getBranchesRepository } from './branches.repository';
export type { Branch, CreateBranchInput, UpdateBranchInput } from './branches.repository';

// Notifications
export { NotificationsRepository, getNotificationsRepository } from './notifications.repository';
export type { Notification, CreateNotificationInput } from './notifications.repository';
