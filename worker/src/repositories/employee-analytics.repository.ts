/**
 * Employee Analytics Repository
 * 
 * تقارير أداء الموظفين:
 * - الملف الشخصي الكامل
 * - التقرير الشهري
 * - أعلى المهام
 * - ملخص الحضور
 */

import { getSQLExecutor } from '../db/sql/executor';
// Import directly from the SQL file (not from index) for Wrangler bundling
import {
    EMPLOYEE_ANALYTICS_QUERIES,
    getCurrentMonthRange,
    calculatePerformanceGrade
} from '../db/sql/employee-analytics-queries';

// ============================================================================
// TYPES
// ============================================================================

export interface EmployeePerformanceSummary {
    employee_id: string;
    full_name: string;
    branch_id: string | null;
    branch_name: string | null;

    // Tasks
    total_tasks_assigned: number;
    tasks_completed: number;
    tasks_cancelled: number;
    tasks_pending: number;
    completion_percentage: number;

    // Points
    total_points_possible: number;
    total_points_earned: number;
    avg_completion_rate: number;
}

export interface TopTask {
    id: string;
    title: string;
    description: string | null;
    task_value: number;
    actual_points_earned: number;
    completion_rate: number;
    completed_at: string;
    priority: string;
    branch_name: string | null;
}

export interface AttendanceSummary {
    employee_id: string;
    total_scheduled_days: number;
    days_present: number;
    days_late: number;
    days_absent: number;
    days_excused: number;
    total_hours_worked: number;
    avg_hours_per_day: number;
    avg_delay_minutes: number;
    total_delay_minutes: number;
    attendance_rate: number;
    punctuality_rate: number;
}

export interface EmployeeFullProfile {
    id: string;
    clerk_id: string;
    full_name: string;
    email: string;
    role: string;
    branch_id: string | null;
    branch_name: string | null;
    hourly_rate: number;
    active: boolean;
    created_at: string;

    // Quick stats
    tasks_last_30_days: number;
    points_last_30_days: number;
    days_present_last_30: number;
    avg_delay_last_30: number;
}

export interface MonthlyReport {
    employee: EmployeeFullProfile;
    performance: EmployeePerformanceSummary;
    attendance: AttendanceSummary;
    topTasks: TopTask[];
    grade: { grade: string; label: string; color: string };
}

// ============================================================================
// REPOSITORY
// ============================================================================

export class EmployeeAnalyticsRepository {
    private sql = getSQLExecutor();

    /**
     * الحصول على الملف الشخصي الكامل للموظف
     */
    async getEmployeeProfile(employeeId: string): Promise<EmployeeFullProfile | null> {
        return this.sql.queryOne<EmployeeFullProfile>(
            EMPLOYEE_ANALYTICS_QUERIES.employeeFullProfile,
            [employeeId]
        );
    }

    /**
     * ملخص أداء المهام الشهري
     */
    async getMonthlyPerformance(
        employeeId: string,
        startDate?: string,
        endDate?: string
    ): Promise<EmployeePerformanceSummary | null> {
        const range = startDate && endDate
            ? { start: startDate, end: endDate }
            : getCurrentMonthRange();

        return this.sql.queryOne<EmployeePerformanceSummary>(
            EMPLOYEE_ANALYTICS_QUERIES.monthlyPerformanceSummary,
            [range.start, range.end, employeeId]
        );
    }

    /**
     * أعلى 10 مهام منجزة
     */
    async getTopCompletedTasks(
        employeeId: string,
        startDate?: string,
        endDate?: string
    ): Promise<TopTask[]> {
        const range = startDate && endDate
            ? { start: startDate, end: endDate }
            : getCurrentMonthRange();

        const result = await this.sql.query<TopTask>(
            EMPLOYEE_ANALYTICS_QUERIES.topCompletedTasks,
            [employeeId, range.start, range.end]
        );

        return result.rows;
    }

    /**
     * ملخص الحضور الشهري
     */
    async getAttendanceSummary(
        employeeId: string,
        startDate?: string,
        endDate?: string
    ): Promise<AttendanceSummary | null> {
        const range = startDate && endDate
            ? { start: startDate, end: endDate }
            : getCurrentMonthRange();

        return this.sql.queryOne<AttendanceSummary>(
            EMPLOYEE_ANALYTICS_QUERIES.monthlyAttendanceSummary,
            [employeeId, range.start, range.end]
        );
    }

    /**
     * التقرير الشهري الكامل للموظف
     * يجمع كل المعلومات في تقرير واحد
     */
    async getFullMonthlyReport(
        employeeId: string,
        startDate?: string,
        endDate?: string
    ): Promise<MonthlyReport | null> {
        const range = startDate && endDate
            ? { start: startDate, end: endDate }
            : getCurrentMonthRange();

        // Fetch all data in parallel
        const [employee, performance, attendance, topTasks] = await Promise.all([
            this.getEmployeeProfile(employeeId),
            this.getMonthlyPerformance(employeeId, range.start, range.end),
            this.getAttendanceSummary(employeeId, range.start, range.end),
            this.getTopCompletedTasks(employeeId, range.start, range.end),
        ]);

        if (!employee) return null;

        // Calculate performance grade
        const completionRate = performance?.completion_percentage || 0;
        const attendanceRate = attendance?.attendance_rate || 0;
        const punctualityRate = attendance?.punctuality_rate || 0;
        const grade = calculatePerformanceGrade(completionRate, attendanceRate, punctualityRate);

        return {
            employee,
            performance: performance || {
                employee_id: employeeId,
                full_name: employee.full_name,
                branch_id: employee.branch_id,
                branch_name: employee.branch_name,
                total_tasks_assigned: 0,
                tasks_completed: 0,
                tasks_cancelled: 0,
                tasks_pending: 0,
                completion_percentage: 0,
                total_points_possible: 0,
                total_points_earned: 0,
                avg_completion_rate: 0,
            },
            attendance: attendance || {
                employee_id: employeeId,
                total_scheduled_days: 0,
                days_present: 0,
                days_late: 0,
                days_absent: 0,
                days_excused: 0,
                total_hours_worked: 0,
                avg_hours_per_day: 0,
                avg_delay_minutes: 0,
                total_delay_minutes: 0,
                attendance_rate: 0,
                punctuality_rate: 0,
            },
            topTasks,
            grade,
        };
    }

    /**
     * ترتيب الموظفين (Leaderboard)
     */
    async getLeaderboard(
        startDate?: string,
        endDate?: string
    ): Promise<{
        employee_id: string;
        full_name: string;
        branch_name: string | null;
        total_points: number;
        tasks_completed: number;
        avg_rate: number;
        rank: number;
    }[]> {
        const range = startDate && endDate
            ? { start: startDate, end: endDate }
            : getCurrentMonthRange();

        const result = await this.sql.query(
            EMPLOYEE_ANALYTICS_QUERIES.monthlyLeaderboard,
            [range.start, range.end]
        );

        return result.rows as any;
    }
}

// ============================================================================
// SINGLETON
// ============================================================================

let repoInstance: EmployeeAnalyticsRepository | null = null;

export function getEmployeeAnalyticsRepository(): EmployeeAnalyticsRepository {
    if (!repoInstance) {
        repoInstance = new EmployeeAnalyticsRepository();
    }
    return repoInstance;
}
