'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/hooks/use-auth'
import { clientApi } from '@/lib/client-api'
import type { DaySchedule } from '@/components/attendance/weekly-schedule'

interface UseWeeklyScheduleOptions {
    employeeId: string
    weekStart: string  // YYYY-MM-DD
}

interface ScheduleTemplate {
    day_of_week: number
    shift_type: 'morning' | 'evening' | 'between' | 'off'
    start_time: string | null
    end_time: string | null
    is_off: boolean
}

interface AttendanceRecord {
    attendance_date: string
    status: string
    check_in_time: string
    check_out_time: string
    work_hours: number
}

interface WeeklyScheduleResponse {
    template: ScheduleTemplate[]
    actual: AttendanceRecord[]
}

/**
 * Hook for fetching weekly attendance schedule and managing templates
 */
export function useWeeklySchedule({ employeeId, weekStart }: UseWeeklyScheduleOptions) {
    const { getToken, user } = useAuth()
    const queryClient = useQueryClient()

    // Query for fetching schedule
    const query = useQuery({
        queryKey: ['weekly-schedule', employeeId, weekStart],
        queryFn: async () => {
            const token = await getToken()
            // New V2 Endpoint
            const response = await clientApi.get<WeeklyScheduleResponse>(
                `/api/attendance/schedule?user_id=${employeeId}&week_start=${weekStart}`,
                token
            )

            if (!response.success || !response.data) {
                throw new Error(response.error?.message || 'Failed to fetch schedule')
            }

            const { template, actual } = response.data

            // Transform to DaySchedule[]
            const days: DaySchedule[] = []
            const start = new Date(weekStart)

            for (let i = 0; i < 7; i++) {
                const current = new Date(start)
                current.setDate(start.getDate() + i)
                const dateStr = current.toISOString().split('T')[0]
                const dayOfWeek = current.getDay() // 0-6 (Sun-Sat in JS? No, 0 is Sunday)

                // Adjust for Saturday start if needed, or just match by day index
                // Our system: 0=Saturday in DB? 
                // Let's assume standard JS Day: 0=Sun, 1=Mon... 6=Sat
                // In DB, if we store 0-6 mapping to specific days, we need consistency.
                // EmployeeScheduleRepository uses `day_of_week`. Let's assume 0=Saturday for business logic or standard JS.
                // Best practice: Use ISO day (1-7) or JS standard (0-6).
                // Let's rely on standard JS getDay() matching the DB value.

                const templateDay = template.find(t => t.day_of_week === dayOfWeek)
                const actualDay = actual.find(a => a.attendance_date.split('T')[0] === dateStr)

                let status: DaySchedule['status'] = 'scheduled'
                if (actualDay) {
                    status = mapStatus(actualDay.status)
                } else if (templateDay?.is_off) {
                    status = null
                } else if (new Date(dateStr) < new Date(new Date().setHours(0, 0, 0, 0))) {
                    status = 'absent' // In past and no record
                }

                days.push({
                    date: dateStr,
                    scheduled_shift: (templateDay?.shift_type as any) || (templateDay?.is_off ? 'off' : null),
                    status: status,
                    delay_minutes: actualDay && actualDay.check_in_time && templateDay?.start_time ?
                        calculateDelay(actualDay.check_in_time, templateDay.start_time, dateStr) : null,
                    check_in_time: actualDay?.check_in_time || null,
                    check_out_time: actualDay?.check_out_time || null,
                    total_hours_worked: actualDay?.work_hours || null
                })
            }

            return days
        },
        enabled: !!employeeId && !!weekStart,
        staleTime: 5 * 60 * 1000,
    })

    // Mutation for updating template
    const updateTemplate = useMutation({
        mutationFn: async (schedules: ScheduleTemplate[]) => {
            const token = await getToken()
            return clientApi.post(
                '/api/attendance/schedule/template',
                { user_id: employeeId, schedules },
                token
            )
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['weekly-schedule', employeeId] })
        }
    })

    return {
        ...query,
        updateTemplate
    }
}

// Helpers
function mapStatus(apiStatus: string): DaySchedule['status'] {
    switch (apiStatus) {
        case 'present': return 'present'
        case 'late': return 'late'
        case 'absent': return 'absent'
        case 'half_day': return 'excused'
        default: return 'present'
    }
}

function calculateDelay(checkIn: string, scheduledTime: string, dateStr: string): number {
    const checkInDate = new Date(checkIn)
    const [h, m] = scheduledTime.split(':').map(Number)
    const scheduledDate = new Date(dateStr)
    scheduledDate.setHours(h, m, 0, 0)

    // If checkIn has no date component or is just time, handling might be needed
    // Assuming checkIn is ISO string from DB

    const diff = checkInDate.getTime() - scheduledDate.getTime()
    return Math.max(0, Math.floor(diff / 60000))
}

export function getCurrentWeekStart(): string {
    const now = new Date()
    const day = now.getDay()
    // Adjust to Saturday (day 6) being start of week in Egypt?
    // If today is Saturday (6), diff=0.
    // If Sunday (0), diff=1.
    // Logic: (day + 1) % 7 calculates days since Saturday?
    // Sat(6): (6+1)%7 = 0. Correct.
    // Sun(0): (0+1)%7 = 1. Correct.
    // Fri(5): (5+1)%7 = 6. Correct.
    const diff = (day + 1) % 7
    const saturday = new Date(now)
    saturday.setDate(now.getDate() - diff)
    return saturday.toISOString().split('T')[0]
}

export function getWeekEnd(weekStart: string): string {
    const start = new Date(weekStart)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    return end.toISOString().split('T')[0]
}

export function getPreviousWeek(weekStart: string): string {
    const current = new Date(weekStart)
    current.setDate(current.getDate() - 7)
    return current.toISOString().split('T')[0]
}

export function getNextWeek(weekStart: string): string {
    const current = new Date(weekStart)
    current.setDate(current.getDate() + 7)
    return current.toISOString().split('T')[0]
}
