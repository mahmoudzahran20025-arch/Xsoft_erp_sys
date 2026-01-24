/**
 * Attendance SQL Queries
 * 
 * SQL-FIRST: Pure SQL strings, no ORM magic.
 * Supports scheduling, variance tracking, and analytics.
 * 
 * Table: attendance
 */

// ============================================================================
// SELECT QUERIES
// ============================================================================

export const ATTENDANCE_QUERIES = {
    // Get attendance records with filters
    findAll: `
    SELECT 
      a.id,
      a.employee_id,
      a.branch_id,
      a.attendance_date,
      a.scheduled_shift,
      a.scheduled_check_in,
      a.scheduled_check_out,
      a.actual_shift,
      a.check_in_time,
      a.check_out_time,
      a.delay_minutes,
      a.early_leave_minutes,
      a.total_hours_worked,
      a.status,
      a.employee_notes,
      a.manager_notes,
      a.created_at,
      a.updated_at,
      u.full_name AS employee_name,
      b.name AS branch_name
    FROM attendance a
    LEFT JOIN users u ON u.id = a.employee_id
    LEFT JOIN branches b ON b.id = a.branch_id
    WHERE 1=1
  `,

    // Get single attendance record
    findById: `
    SELECT a.*, u.full_name AS employee_name, b.name AS branch_name
    FROM attendance a
    LEFT JOIN users u ON u.id = a.employee_id
    LEFT JOIN branches b ON b.id = a.branch_id
    WHERE a.id = ?
  `,

    // Get attendance by employee and date (unique constraint)
    findByEmployeeDate: `
    SELECT * FROM attendance 
    WHERE employee_id = ? AND attendance_date = ?
  `,

    // Get weekly schedule for an employee
    findWeeklySchedule: `
    SELECT 
      a.*,
      u.full_name AS employee_name
    FROM attendance a
    LEFT JOIN users u ON u.id = a.employee_id
    WHERE a.employee_id = ?
      AND a.attendance_date >= ?
      AND a.attendance_date <= ?
    ORDER BY a.attendance_date ASC
  `,

    // Get branch schedule for a week
    findBranchWeeklySchedule: `
    SELECT 
      a.*,
      u.full_name AS employee_name
    FROM attendance a
    LEFT JOIN users u ON u.id = a.employee_id
    WHERE a.branch_id = ?
      AND a.attendance_date >= ?
      AND a.attendance_date <= ?
    ORDER BY a.attendance_date ASC, u.full_name ASC
  `,

    // ============================================================================
    // ANALYTICS QUERIES
    // ============================================================================

    // Shift coverage analysis
    shiftCoverage: `
    SELECT 
      a.scheduled_shift,
      COUNT(*) AS total_shifts,
      SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS present_count,
      SUM(CASE WHEN a.status = 'late' THEN 1 ELSE 0 END) AS late_count,
      SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
      AVG(a.delay_minutes) AS avg_delay_minutes,
      AVG(a.total_hours_worked) AS avg_hours_worked
    FROM attendance a
    WHERE a.attendance_date >= ?
      AND a.attendance_date <= ?
    GROUP BY a.scheduled_shift
  `,

    // Employee attendance summary
    employeeSummary: `
    SELECT 
      a.employee_id,
      u.full_name AS employee_name,
      u.branch_id,
      b.name AS branch_name,
      COUNT(*) AS total_days,
      SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS days_present,
      SUM(CASE WHEN a.status = 'late' THEN 1 ELSE 0 END) AS days_late,
      SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) AS days_absent,
      AVG(a.delay_minutes) AS avg_delay,
      SUM(a.total_hours_worked) AS total_hours
    FROM attendance a
    LEFT JOIN users u ON u.id = a.employee_id
    LEFT JOIN branches b ON b.id = u.branch_id
    WHERE a.attendance_date >= ?
      AND a.attendance_date <= ?
    GROUP BY a.employee_id
    ORDER BY days_present DESC
  `,

    // Daily attendance heatmap data
    heatmapData: `
    SELECT 
      a.employee_id,
      u.full_name AS employee_name,
      a.attendance_date,
      a.scheduled_shift,
      a.status,
      a.delay_minutes
    FROM attendance a
    LEFT JOIN users u ON u.id = a.employee_id
    WHERE a.branch_id = ?
      AND a.attendance_date >= ?
      AND a.attendance_date <= ?
    ORDER BY u.full_name, a.attendance_date
  `,

    // ============================================================================
    // INSERT QUERIES
    // ============================================================================

    // Insert scheduled attendance (manager creates schedule)
    insertSchedule: `
    INSERT INTO attendance (
      id, employee_id, branch_id, attendance_date,
      scheduled_shift, scheduled_check_in, scheduled_check_out,
      status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?)
  `,

    // ============================================================================
    // UPDATE QUERIES
    // ============================================================================

    // Record check-in
    recordCheckIn: `
    UPDATE attendance SET
      check_in_time = ?,
      actual_shift = scheduled_shift,
      delay_minutes = CAST(
        (julianday(?) - julianday(scheduled_check_in)) * 24 * 60 AS INTEGER
      ),
      status = CASE 
        WHEN CAST((julianday(?) - julianday(scheduled_check_in)) * 24 * 60 AS INTEGER) > 15 
        THEN 'late' 
        ELSE 'present' 
      END,
      updated_at = ?
    WHERE id = ?
  `,

    // Record check-out
    recordCheckOut: `
    UPDATE attendance SET
      check_out_time = ?,
      early_leave_minutes = CASE 
        WHEN scheduled_check_out IS NOT NULL 
        THEN CAST((julianday(scheduled_check_out) - julianday(?)) * 24 * 60 AS INTEGER)
        ELSE 0 
      END,
      total_hours_worked = CAST(
        (julianday(?) - julianday(check_in_time)) * 24 AS REAL
      ),
      updated_at = ?
    WHERE id = ?
  `,

    // Update schedule (manager action)
    updateSchedule: `
    UPDATE attendance SET
      scheduled_shift = COALESCE(?, scheduled_shift),
      scheduled_check_in = COALESCE(?, scheduled_check_in),
      scheduled_check_out = COALESCE(?, scheduled_check_out),
      modification_reason = ?,
      modified_by = ?,
      updated_at = ?
    WHERE id = ?
  `,

    // Mark as absent (automated or manual)
    markAbsent: `
    UPDATE attendance SET
      status = 'absent',
      manager_notes = COALESCE(?, manager_notes),
      updated_at = ?
    WHERE id = ?
  `,

    // ============================================================================
    // DELETE QUERIES
    // ============================================================================

    delete: `
    DELETE FROM attendance WHERE id = ?
  `,
} as const;

// ============================================================================
// DYNAMIC QUERY BUILDERS
// ============================================================================

/**
 * Build filtered attendance query
 */
export function buildAttendanceQuery(filters: {
    branch_id?: string;
    employee_id?: string;
    date_from?: string;
    date_to?: string;
    status?: string;
    scheduled_shift?: string;
}): { sql: string; params: unknown[] } {
    let sql = ATTENDANCE_QUERIES.findAll;
    const params: unknown[] = [];

    if (filters.branch_id) {
        sql += ` AND a.branch_id = ?`;
        params.push(filters.branch_id);
    }

    if (filters.employee_id) {
        sql += ` AND a.employee_id = ?`;
        params.push(filters.employee_id);
    }

    if (filters.date_from) {
        sql += ` AND a.attendance_date >= ?`;
        params.push(filters.date_from);
    }

    if (filters.date_to) {
        sql += ` AND a.attendance_date <= ?`;
        params.push(filters.date_to);
    }

    if (filters.status && filters.status !== 'all') {
        sql += ` AND a.status = ?`;
        params.push(filters.status);
    }

    if (filters.scheduled_shift && filters.scheduled_shift !== 'all') {
        sql += ` AND a.scheduled_shift = ?`;
        params.push(filters.scheduled_shift);
    }

    sql += ` ORDER BY a.attendance_date DESC, u.full_name ASC`;

    return { sql, params };
}

/**
 * Get week bounds (Saturday to Friday)
 */
export function getWeekBounds(date: Date): { start: string; end: string } {
    const d = new Date(date);
    const day = d.getDay();

    // Adjust to Saturday (day 6)
    const diffToSaturday = (day + 1) % 7;
    const saturday = new Date(d);
    saturday.setDate(d.getDate() - diffToSaturday);

    // Friday is 6 days after Saturday
    const friday = new Date(saturday);
    friday.setDate(saturday.getDate() + 6);

    return {
        start: saturday.toISOString().split('T')[0],
        end: friday.toISOString().split('T')[0],
    };
}
