'use client'

import * as React from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
    Trophy,
    Medal,
    Star,
    TrendingUp,
    User,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { clientApi } from '@/lib/client-api'
import { useAuth } from '@clerk/nextjs'
import { RequirePermission } from '@/components/auth/require-permission'

interface LeaderboardEmployee {
    employee_id: string
    full_name: string
    branch_name: string | null
    total_points: number
    tasks_completed: number
    avg_rate: number
    rank: number
    badge: string | null
}

export default function LeaderboardPage() {
    const { getToken } = useAuth()

    const { data: leaderboard, isLoading } = useQuery({
        queryKey: ['employee-leaderboard'],
        queryFn: async () => {
            const token = await getToken()
            const response = await clientApi.get('/api/employees/leaderboard', token)
            if (!response.success) throw new Error(response.error?.message)
            return response.data as LeaderboardEmployee[]
        },
    })

    return (
        <RequirePermission permission="reports.read">
            <div className="space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Trophy className="h-7 w-7 text-amber-500" />
                        لوحة المتصدرين
                    </h1>
                    <p className="text-muted-foreground">
                        ترتيب الموظفين حسب النقاط المكتسبة هذا الشهر
                    </p>
                </div>

                {/* Top 3 Podium */}
                {!isLoading && leaderboard && leaderboard.length >= 3 && (
                    <div className="grid grid-cols-3 gap-4 mb-8">
                        {/* 2nd Place */}
                        <PodiumCard
                            employee={leaderboard[1]}
                            position={2}
                            color="bg-gray-400"
                            height="h-32"
                        />
                        {/* 1st Place */}
                        <PodiumCard
                            employee={leaderboard[0]}
                            position={1}
                            color="bg-amber-500"
                            height="h-40"
                        />
                        {/* 3rd Place */}
                        <PodiumCard
                            employee={leaderboard[2]}
                            position={3}
                            color="bg-amber-700"
                            height="h-28"
                        />
                    </div>
                )}

                {/* Full Leaderboard */}
                <Card>
                    <CardHeader>
                        <CardTitle>جميع الموظفين</CardTitle>
                        <CardDescription>
                            الترتيب الكامل لأداء الموظفين هذا الشهر
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isLoading ? (
                            <div className="space-y-3">
                                {[...Array(5)].map((_, i) => (
                                    <Skeleton key={i} className="h-16 w-full" />
                                ))}
                            </div>
                        ) : !leaderboard || leaderboard.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                لا توجد بيانات متاحة
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {leaderboard.map((employee) => (
                                    <Link
                                        key={employee.employee_id}
                                        href={`/dashboard/employees/${employee.employee_id}`}
                                        className="block"
                                    >
                                        <div className="flex items-center justify-between p-4 rounded-lg hover:bg-muted/50 transition-colors border">
                                            {/* Rank & Info */}
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${employee.rank === 1 ? 'bg-amber-500' :
                                                    employee.rank === 2 ? 'bg-gray-400' :
                                                        employee.rank === 3 ? 'bg-amber-700' :
                                                            'bg-muted text-muted-foreground'
                                                    }`}>
                                                    {employee.rank <= 3 ? (
                                                        <Medal className="h-5 w-5" />
                                                    ) : (
                                                        employee.rank
                                                    )}
                                                </div>

                                                <Avatar>
                                                    <AvatarFallback>
                                                        {employee.full_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                                    </AvatarFallback>
                                                </Avatar>

                                                <div>
                                                    <p className="font-medium flex items-center gap-2">
                                                        {employee.full_name}
                                                        {employee.badge && (
                                                            <span className="text-sm">{employee.badge.split(' ')[0]}</span>
                                                        )}
                                                    </p>
                                                    <p className="text-sm text-muted-foreground">
                                                        {employee.branch_name || 'No Branch'}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Stats */}
                                            <div className="flex items-center gap-6">
                                                <div className="text-center">
                                                    <p className="text-sm text-muted-foreground">المهام</p>
                                                    <p className="font-bold">{employee.tasks_completed}</p>
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-sm text-muted-foreground">التقييم</p>
                                                    <p className="font-bold">{employee.avg_rate.toFixed(0)}%</p>
                                                </div>
                                                <Badge className="bg-amber-500 hover:bg-amber-600 text-lg px-4 py-1">
                                                    <Star className="h-4 w-4 mr-1" />
                                                    {employee.total_points}
                                                </Badge>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </RequirePermission>
    )
}

// Podium Card for Top 3
function PodiumCard({
    employee,
    position,
    color,
    height,
}: {
    employee: LeaderboardEmployee
    position: number
    color: string
    height: string
}) {
    return (
        <Link href={`/dashboard/employees/${employee.employee_id}`}>
            <Card className={`text-center transition-transform hover:scale-105 ${position === 1 ? 'ring-2 ring-amber-500' : ''
                }`}>
                <CardContent className="pt-6">
                    <div className={`mx-auto w-16 h-16 rounded-full ${color} flex items-center justify-center mb-3`}>
                        {position === 1 ? (
                            <Trophy className="h-8 w-8 text-white" />
                        ) : (
                            <Medal className="h-8 w-8 text-white" />
                        )}
                    </div>
                    <p className="font-bold text-lg">{employee.full_name}</p>
                    <p className="text-sm text-muted-foreground mb-2">
                        {employee.branch_name || 'No Branch'}
                    </p>
                    <Badge className="bg-amber-500 text-lg px-3 py-1">
                        <Star className="h-4 w-4 mr-1" />
                        {employee.total_points} نقطة
                    </Badge>
                    <p className="text-sm text-muted-foreground mt-2">
                        {employee.tasks_completed} مهمة • {employee.avg_rate.toFixed(0)}% تقييم
                    </p>
                </CardContent>
            </Card>
        </Link>
    )
}
