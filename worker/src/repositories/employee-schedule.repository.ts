import { getSQLExecutor } from '../db/sql/executor';

// Define types since we can't import Drizzle inferred types easily in repository without circular deps issues sometimes
export interface EmployeeSchedule {
    id: string;
    user_id: string;
    branch_id: string;
    day_of_week: number;
    shift_type: 'morning' | 'evening' | 'between' | 'off';
    start_time: string | null;
    end_time: string | null;
    is_off: boolean; // boolean stored as 0/1 in SQLite, but handled as logic
    created_at: string;
    updated_at: string;
}

export interface NewEmployeeSchedule {
    user_id: string;
    branch_id: string;
    day_of_week: number;
    shift_type: 'morning' | 'evening' | 'between' | 'off';
    start_time: string | null;
    end_time: string | null;
    is_off: boolean;
}

export class EmployeeScheduleRepository {
    async findByUserId(userId: string): Promise<EmployeeSchedule[]> {
        const sql = getSQLExecutor();
        const results = await sql.execute(
            `SELECT * FROM employee_schedules WHERE user_id = ? ORDER BY day_of_week`,
            [userId]
        );
        return results as unknown as EmployeeSchedule[];
    }

    async findByUserIdAndDay(userId: string, dayOfWeek: number): Promise<EmployeeSchedule | null> {
        const sql = getSQLExecutor();
        const results = await sql.execute(
            `SELECT * FROM employee_schedules WHERE user_id = ? AND day_of_week = ? LIMIT 1`,
            [userId, dayOfWeek]
        );
        return (results[0] as unknown as EmployeeSchedule) || null;
    }

    async upsert(schedule: NewEmployeeSchedule): Promise<void> {
        const sql = getSQLExecutor();

        // Check if exists
        const existing = await this.findByUserIdAndDay(schedule.user_id, schedule.day_of_week);

        if (existing) {
            await sql.execute(
                `UPDATE employee_schedules 
                 SET shift_type = ?, start_time = ?, end_time = ?, is_off = ?, updated_at = datetime('now')
                 WHERE id = ?`,
                [
                    schedule.shift_type,
                    schedule.start_time,
                    schedule.end_time,
                    schedule.is_off ? 1 : 0,
                    existing.id
                ]
            );
        } else {
            const id = crypto.randomUUID();
            await sql.execute(
                `INSERT INTO employee_schedules (id, user_id, branch_id, day_of_week, shift_type, start_time, end_time, is_off)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    id,
                    schedule.user_id,
                    schedule.branch_id,
                    schedule.day_of_week,
                    schedule.shift_type,
                    schedule.start_time,
                    schedule.end_time,
                    schedule.is_off ? 1 : 0
                ]
            );
        }
    }

    async deleteUserSchedule(userId: string): Promise<void> {
        const sql = getSQLExecutor();
        await sql.execute('DELETE FROM employee_schedules WHERE user_id = ?', [userId]);
    }
}
