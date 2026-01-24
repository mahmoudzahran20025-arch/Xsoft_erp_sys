/**
 * Employee Performance Analytics SQL Queries
 * 
 * تقارير أداء الموظفين:
 * - إجمالي النقاط الشهرية
 * - أعلى 10 مهام منجزة
 * - ملخص الحضور والانصراف
 * - التقييم العام للموظف
 */

// ============================================================================
// EMPLOYEE MONTHLY PERFORMANCE
// ============================================================================

export const EMPLOYEE_ANALYTICS_QUERIES = {
  /**
   * ملخص أداء الموظف الشهري
   * يشمل: النقاط، المهام، معدل الإنجاز
   */
  monthlyPerformanceSummary: `
    SELECT 
      u.id AS employee_id,
      u.full_name,
      u.branch_id,
      b.name AS branch_name,
      
      -- Tasks Metrics
      COUNT(t.id) AS total_tasks_assigned,
      SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) AS tasks_completed,
      SUM(CASE WHEN t.status = 'cancelled' THEN 1 ELSE 0 END) AS tasks_cancelled,
      SUM(CASE WHEN t.status = 'pending' THEN 1 ELSE 0 END) AS tasks_pending,
      
      -- Points Metrics (Gamification)
      COALESCE(SUM(t.task_value), 0) AS total_points_possible,
      COALESCE(SUM(CASE WHEN t.status = 'completed' THEN t.actual_points_earned ELSE 0 END), 0) AS total_points_earned,
      
      -- Completion Rate
      CASE 
        WHEN COUNT(t.id) > 0 
        THEN ROUND(
          (SUM(CASE WHEN t.status = 'completed' THEN 1.0 ELSE 0 END) / COUNT(t.id)) * 100, 
          1
        )
        ELSE 0 
      END AS completion_percentage,
      
      -- Average Rating
      COALESCE(AVG(CASE WHEN t.completion_rate IS NOT NULL THEN t.completion_rate END), 0) AS avg_completion_rate
      
    FROM users u
    LEFT JOIN branches b ON b.id = u.branch_id
    LEFT JOIN tasks t ON t.assigned_to = u.id 
      AND t.created_at >= ?  -- start_date
      AND t.created_at < ?   -- end_date
    WHERE u.id = ?
    GROUP BY u.id
  `,

  /**
   * أعلى 10 مهام قيمة تم إنجازها للموظف
   */
  topCompletedTasks: `
    SELECT 
      t.id,
      t.title,
      t.description,
      t.task_value,
      t.actual_points_earned,
      t.completion_rate,
      t.completed_at,
      t.priority,
      b.name AS branch_name
    FROM tasks t
    LEFT JOIN branches b ON b.id = t.branch_id
    WHERE t.assigned_to = ?
      AND t.status = 'completed'
      AND t.created_at >= ?  -- start_date
      AND t.created_at < ?   -- end_date
    ORDER BY t.actual_points_earned DESC, t.task_value DESC
    LIMIT 10
  `,

  /**
   * ملخص الحضور الشهري للموظف
   */
  monthlyAttendanceSummary: `
    SELECT 
      a.user_id AS employee_id,
      
      -- Attendance Counts
      COUNT(*) AS total_scheduled_days,
      SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS days_present,
      SUM(CASE WHEN a.status = 'late' THEN 1 ELSE 0 END) AS days_late,
      SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) AS days_absent,
      SUM(CASE WHEN a.status = 'excused' THEN 1 ELSE 0 END) AS days_excused,
      
      -- Hours Worked
      COALESCE(SUM(a.total_hours_worked), 0) AS total_hours_worked,
      COALESCE(AVG(a.total_hours_worked), 0) AS avg_hours_per_day,
      
      -- Punctuality
      COALESCE(AVG(a.delay_minutes), 0) AS avg_delay_minutes,
      SUM(CASE WHEN a.delay_minutes > 0 THEN a.delay_minutes ELSE 0 END) AS total_delay_minutes,
      
      -- Attendance Rate
      CASE 
        WHEN COUNT(*) > 0 
        THEN ROUND(
          (SUM(CASE WHEN a.status IN ('present', 'late') THEN 1.0 ELSE 0 END) / COUNT(*)) * 100, 
          1
        )
        ELSE 0 
      END AS attendance_rate,
      
      -- Punctuality Rate (on-time arrivals)
      CASE 
        WHEN SUM(CASE WHEN a.status IN ('present', 'late') THEN 1 ELSE 0 END) > 0 
        THEN ROUND(
          (SUM(CASE WHEN a.status = 'present' AND (a.delay_minutes IS NULL OR a.delay_minutes <= 5) THEN 1.0 ELSE 0 END) 
           / SUM(CASE WHEN a.status IN ('present', 'late') THEN 1.0 ELSE 0 END)) * 100, 
          1
        )
        ELSE 0 
      END AS punctuality_rate
      
    FROM attendance a
    WHERE a.user_id = ?
      AND a.attendance_date >= ?  -- start_date
      AND a.attendance_date < ?   -- end_date
    GROUP BY a.user_id
  `,

  /**
   * الملف الشخصي الكامل للموظف (نظرة عامة)
   * يستخدم عند فتح صفحة الموظف
   */
  employeeFullProfile: `
    SELECT 
      u.id,
      u.clerk_id,
      u.full_name,
      u.email,
      u.role,
      u.branch_id,
      b.name AS branch_name,
      u.hourly_rate,
      u.active,
      u.created_at,
      
      -- Last 30 Days Tasks Summary
      (SELECT COUNT(*) FROM tasks WHERE assigned_to = u.id AND created_at >= date('now', '-30 days')) AS tasks_last_30_days,
      (SELECT COALESCE(SUM(actual_points_earned), 0) FROM tasks WHERE assigned_to = u.id AND status = 'completed' AND created_at >= date('now', '-30 days')) AS points_last_30_days,
      
      -- Last 30 Days Attendance Summary
      (SELECT COUNT(*) FROM attendance WHERE user_id = u.id AND status IN ('present', 'late') AND attendance_date >= date('now', '-30 days')) AS days_present_last_30,
      (SELECT COALESCE(AVG(delay_minutes), 0) FROM attendance WHERE user_id = u.id AND attendance_date >= date('now', '-30 days')) AS avg_delay_last_30
      
    FROM users u
    LEFT JOIN branches b ON b.id = u.branch_id
    WHERE u.id = ?
  `,

  /**
   * ترتيب الموظفين حسب النقاط (Leaderboard) - شهري
   */
  monthlyLeaderboard: `
    SELECT 
      u.id AS employee_id,
      u.full_name,
      u.branch_id,
      b.name AS branch_name,
      
      -- Points
      COALESCE(SUM(t.actual_points_earned), 0) AS total_points,
      COUNT(CASE WHEN t.status = 'completed' THEN 1 END) AS tasks_completed,
      COALESCE(AVG(t.completion_rate), 0) AS avg_rate,
      
      -- Ranking
      RANK() OVER (ORDER BY COALESCE(SUM(t.actual_points_earned), 0) DESC) AS rank
      
    FROM users u
    LEFT JOIN branches b ON b.id = u.branch_id
    LEFT JOIN tasks t ON t.assigned_to = u.id 
      AND t.status = 'completed'
      AND t.created_at >= ?  -- start_date
      AND t.created_at < ?   -- end_date
    WHERE u.role NOT IN ('Admin')
      AND u.active = 1
    GROUP BY u.id
    HAVING total_points > 0
    ORDER BY total_points DESC
    LIMIT 20
  `,

  /**
   * تفاصيل المهام للموظف (كل المهام في فترة)
   */
  employeeTasksDetail: `
    SELECT 
      t.id,
      t.title,
      t.description,
      t.task_type,
      t.task_value,
      t.actual_points_earned,
      t.completion_rate,
      t.status,
      t.priority,
      t.due_date,
      t.completed_at,
      t.created_at,
      t.manager_notes,
      t.employee_notes,
      b.name AS branch_name,
      creator.full_name AS created_by_name
    FROM tasks t
    LEFT JOIN branches b ON b.id = t.branch_id
    LEFT JOIN users creator ON creator.id = t.created_by
    WHERE t.assigned_to = ?
      AND t.created_at >= ?  -- start_date
      AND t.created_at < ?   -- end_date
    ORDER BY t.created_at DESC
  `,

  /**
   * تفاصيل الحضور للموظف (أسبوع أو شهر)
   */
  employeeAttendanceDetail: `
    SELECT 
      a.id,
      a.attendance_date,
      a.scheduled_shift,
      a.check_in_time,
      a.check_out_time,
      a.delay_minutes,
      a.total_hours_worked,
      a.status,
      a.notes AS employee_notes
    FROM attendance a
    WHERE a.user_id = ?
      AND a.attendance_date >= ?  -- start_date
      AND a.attendance_date <= ?  -- end_date
    ORDER BY a.attendance_date DESC
  `,
} as const;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get date range for current month
 */
export function getCurrentMonthRange(): { start: string; end: string } {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  return {
    start: firstDay.toISOString().split('T')[0],
    end: lastDay.toISOString().split('T')[0],
  };
}

/**
 * Get date range for last N days
 */
export function getLastNDaysRange(days: number): { start: string; end: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);

  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
  };
}

/**
 * Calculate performance grade based on metrics
 */
export function calculatePerformanceGrade(
  completionRate: number,
  attendanceRate: number,
  punctualityRate: number
): { grade: string; label: string; color: string } {
  const avgScore = (completionRate + attendanceRate + punctualityRate) / 3;

  if (avgScore >= 90) return { grade: 'A', label: '⭐ Excellent', color: 'green' };
  if (avgScore >= 75) return { grade: 'B', label: '🟢 Good', color: 'blue' };
  if (avgScore >= 60) return { grade: 'C', label: '🟡 Average', color: 'yellow' };
  if (avgScore >= 40) return { grade: 'D', label: '🟠 Needs Improvement', color: 'orange' };
  return { grade: 'F', label: '🔴 Poor', color: 'red' };
}
