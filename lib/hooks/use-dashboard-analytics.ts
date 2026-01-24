'use client'

import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@clerk/nextjs'
import { clientApi } from '@/lib/client-api'

/**
 * Dashboard Analytics Hook
 * 
 * Fetches computed analytics data for the dashboard.
 * Following KISS principle: Uses existing APIs, no new backend code.
 */

interface LeaderboardEntry {
    user_id: string
    full_name: string
    role: string
    total_points: number
    completed_tasks: number
    badge: string | null
}

interface AttendanceStats {
    today_present: number
    today_late: number
    today_absent: number
    total_employees: number
}

export function useDashboardAnalytics() {
    const { getToken } = useAuth()

    // Fetch leaderboard (top 5 for dashboard)
    const leaderboardQuery = useQuery({
        queryKey: ['dashboard-leaderboard'],
        queryFn: async () => {
            const token = await getToken()
            const today = new Date()
            const thirtyDaysAgo = new Date(today)
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

            const response = await clientApi.get<LeaderboardEntry[]>(
                `/api/employees/leaderboard?start_date=${thirtyDaysAgo.toISOString().split('T')[0]}&end_date=${today.toISOString().split('T')[0]}`,
                token
            )

            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch leaderboard')
            }

            // Return top 5 for dashboard display
            return (response.data || []).slice(0, 5)
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
    })

    // Fetch today's attendance summary
    const attendanceQuery = useQuery({
        queryKey: ['dashboard-attendance-today'],
        queryFn: async () => {
            const token = await getToken()
            const today = new Date().toISOString().split('T')[0]

            const response = await clientApi.get<any>(
                `/api/attendance?start_date=${today}&end_date=${today}&limit=200`,
                token
            )

            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch attendance')
            }

            // Compute stats from raw data
            const data = response.data?.data || []
            const aggregations = response.data?.aggregations || {}

            const stats: AttendanceStats = {
                today_present: aggregations.present_days || data.filter((a: any) => a.status === 'present').length,
                today_late: aggregations.late_days || data.filter((a: any) => a.status === 'late').length,
                today_absent: 0, // Computed lazily - would need total employee count
                total_employees: data.length
            }

            return stats
        },
        staleTime: 2 * 60 * 1000, // 2 minutes (more fresh for attendance)
    })

    return {
        leaderboard: leaderboardQuery.data || [],
        leaderboardLoading: leaderboardQuery.isLoading,
        attendance: attendanceQuery.data,
        attendanceLoading: attendanceQuery.isLoading,
    }
}
