/**
 * Attendance Repository
 * 
 * SQL-First data access for attendance:
 * - Daily attendance records
 * - Check-in/Check-out
 * - Variance tracking (delay, early leave)
 * - Weekly schedule queries
 */

import { getSQLExecutor } from '../db/sql/executor';

// ============================================================================
// TYPES
// ============================================================================

export interface AttendanceRecord {
    id: string;
    user_id: string;
    branch_id: string;
    attendance_date: string;
    scheduled_shift: 'morning' | 'between' | 'night' | 'off' | null;
    check_in_time: string | null;
    check_out_time: string | null;
    delay_minutes: number;
    total_hours_worked: number | null;
    status: 'scheduled' | 'present' | 'late' | 'absent' | 'excused';
    notes: string | null;
    created_at: string;
    updated_at: string;
}

export interface CreateAttendanceInput {
    user_id: string;
    branch_id: string;
    attendance_date: string;
    scheduled_shift?: string;
    status?: string;
}

export interface CheckInInput {
    id: string;
    check_in_time: string;
    scheduled_check_in?: string;
}

export interface CheckOutInput {
    id: string;
    check_out_time: string;
}

// ============================================================================
// QUERIES
// ============================================================================

const ATTENDANCE_QUERIES = {
    findByDateRange: `
    SELECT 
      a.*,
      u.full_name AS employee_name,
      b.name AS branch_name
    FROM attendance a
    LEFT JOIN users u ON u.id = a.user_id
    LEFT JOIN branches b ON b.id = a.branch_id
    WHERE a.user_id = ?
      AND a.attendance_date >= ?
      AND a.attendance_date <= ?
    ORDER BY a.attendance_date DESC
  `,

    findById: `
    SELECT a.*, u.full_name AS employee_name
    FROM attendance a
    LEFT JOIN users u ON u.id = a.user_id
    WHERE a.id = ?
  `,

    insert: `
    INSERT INTO attendance (
      id, user_id, branch_id, attendance_date, 
      scheduled_shift, status, delay_minutes,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
  `,

    checkIn: `
    UPDATE attendance
    SET check_in_time = ?,
        delay_minutes = ?,
        status = CASE WHEN ? > 15 THEN 'late' ELSE 'present' END,
        updated_at = ?
    WHERE id = ?
  `,

    checkOut: `
    UPDATE attendance
    SET check_out_time = ?,
        total_hours_worked = ?,
        updated_at = ?
    WHERE id = ?
  `,

    updateStatus: `
    UPDATE attendance
    SET status = ?, notes = ?, updated_at = ?
    WHERE id = ?
  `,

    findApprovedExemption: `
    SELECT id, type, reason 
    FROM attendance_requests
    WHERE user_id = ? 
      AND request_date = ? 
      AND status = 'approved'
      AND type IN ('late_entry', 'leave', 'remote_work')
    LIMIT 1
  `,

    branchDailyReport: `
    SELECT 
      a.attendance_date,
      COUNT(*) AS total_employees,
      SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS present,
      SUM(CASE WHEN a.status = 'late' THEN 1 ELSE 0 END) AS late,
      SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) AS absent,
      AVG(a.delay_minutes) AS avg_delay
    FROM attendance a
    WHERE a.branch_id = ?
      AND a.attendance_date >= ?
      AND a.attendance_date <= ?
    GROUP BY a.attendance_date
    ORDER BY a.attendance_date DESC
  `,
} as const;

// ============================================================================
// REPOSITORY
// ============================================================================

export class AttendanceRepository {
    private sql = getSQLExecutor();

    /**
     * Get attendance records for employee in date range
     */
    async getByDateRange(
        userId: string,
        startDate: string,
        endDate: string
    ): Promise<AttendanceRecord[]> {
        const result = await this.sql.query<AttendanceRecord>(
            ATTENDANCE_QUERIES.findByDateRange,
            [userId, startDate, endDate]
        );
        return result.rows;
    }

    /**
     * Get single attendance record
     */
    async getById(id: string): Promise<AttendanceRecord | null> {
        return this.sql.queryOne<AttendanceRecord>(
            ATTENDANCE_QUERIES.findById,
            [id]
        );
    }

    /**
     * Create attendance record (scheduled)
     */
    async create(input: CreateAttendanceInput): Promise<{ id: string }> {
        const id = crypto.randomUUID();
        const now = new Date().toISOString();

        await this.sql.execute(ATTENDANCE_QUERIES.insert, [
            id,
            input.user_id,
            input.branch_id,
            input.attendance_date,
            input.scheduled_shift || null,
            input.status || 'scheduled',
            now,
            now,
        ]);

        return { id };
    }

    /**
     * Record check-in time
     */
    async checkIn(input: CheckInInput): Promise<void> {
        const now = new Date().toISOString();

        // Calculate delay if scheduled_check_in provided
        let delayMinutes = 0;
        if (input.scheduled_check_in) {
            const scheduled = new Date(`1970-01-01T${input.scheduled_check_in}`);
            const actual = new Date(`1970-01-01T${input.check_in_time.split('T')[1]?.substring(0, 8) || input.check_in_time}`);
            delayMinutes = Math.max(0, Math.floor((actual.getTime() - scheduled.getTime()) / 60000));
        }

        await this.sql.execute(ATTENDANCE_QUERIES.checkIn, [
            input.check_in_time,
            delayMinutes,
            delayMinutes,
            now,
            input.id,
        ]);
    }

    /**
     * Record check-out time
     */
    async checkOut(input: CheckOutInput): Promise<void> {
        const now = new Date().toISOString();

        // Get record to calculate hours worked
        const record = await this.getById(input.id);
        let hoursWorked = null;

        if (record?.check_in_time) {
            const checkIn = new Date(record.check_in_time);
            const checkOut = new Date(input.check_out_time);
            hoursWorked = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);
            hoursWorked = Math.round(hoursWorked * 100) / 100; // 2 decimal places
        }

        await this.sql.execute(ATTENDANCE_QUERIES.checkOut, [
            input.check_out_time,
            hoursWorked,
            now,
            input.id,
        ]);
    }

    /**
     * Update attendance status
     */
    async updateStatus(
        id: string,
        status: string,
        notes?: string
    ): Promise<void> {
        const now = new Date().toISOString();
        await this.sql.execute(ATTENDANCE_QUERIES.updateStatus, [
            status,
            notes || null,
            now,
            id,
        ]);
    }

    /**
     * Get branch daily attendance report
     */
    async getBranchDailyReport(
        branchId: string,
        startDate: string,
        endDate: string
    ): Promise<any[]> {
        const result = await this.sql.query(
            ATTENDANCE_QUERIES.branchDailyReport,
            [branchId, startDate, endDate]
        );
        return result.rows as any[];
    }

    /**
     * Find approved exemption for a specific date
     */
    async findApprovedExemption(
        userId: string,
        date: string
    ): Promise<{ id: string; type: string; reason: string } | null> {
        return this.sql.queryOne(
            ATTENDANCE_QUERIES.findApprovedExemption,
            [userId, date]
        );
    }

    /**
     * Create Exemption Request
     */
    async createRequest(input: {
        user_id: string;
        branch_id: string;
        type: string;
        request_date: string;
        reason: string;
    }): Promise<{ id: string }> {
        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        await this.sql.execute(`
            INSERT INTO attendance_requests (id, user_id, branch_id, type, request_date, reason, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)
        `, [id, input.user_id, input.branch_id, input.type, input.request_date, input.reason, now, now]);
        return { id };
    }

    /**
     * Get User Requests
     */
    async getUserRequests(userId: string): Promise<any[]> {
        const result = await this.sql.query(`
            SELECT * FROM attendance_requests WHERE user_id = ? ORDER BY created_at DESC
        `, [userId]);
        return result.rows;
    }
}

// ============================================================================
// SINGLETON
// ============================================================================

let instance: AttendanceRepository | null = null;

export function getAttendanceRepository(): AttendanceRepository {
    if (!instance) {
        instance = new AttendanceRepository();
    }
    return instance;
}
