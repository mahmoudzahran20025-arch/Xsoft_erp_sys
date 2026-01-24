'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import {
    Trophy,
    Target,
    Clock,
    CheckCircle2,
    AlertCircle,
    Star,
    Coins,
    Calendar,
    TrendingUp,
    User,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { clientApi } from '@/lib/client-api'
import { useAuth } from '@clerk/nextjs'

// Types
interface EmployeeReport {
    employee: {
        id: string
        full_name: string
        email: string
        role: string
        branch_name: string | null
        tasks_last_30_days: number
        points_last_30_days: number
        days_present_last_30: number
    }
    performance: {
        tasks_completed: number
        tasks_pending: number
        total_points_earned: number
        total_points_possible: number
        completion_percentage: number
        avg_completion_rate: number
    }
    attendance: {
        days_present: number
        days_late: number
        days_absent: number
        attendance_rate: number
        punctuality_rate: number
        avg_delay_minutes: number
    }
    topTasks: Array<{
        id: string
        title: string
        actual_points_earned: number
        completion_rate: number
        completed_at: string
        priority: string
    }>
    grade: {
        grade: string
        label: string
        color: string
    }
}

export default function EmployeeProfilePage() {
    const params = useParams()
    const employeeId = params?.id as string
    const { getToken } = useAuth()

    const { data: report, isLoading, error } = useQuery({
        queryKey: ['employee-report', employeeId],
        queryFn: async () => {
            const token = await getToken()
            const response = await clientApi.get(`/api/employees/${employeeId}/report`, token)
            if (!response.success) throw new Error(response.error?.message)
            return response.data as EmployeeReport
        },
        enabled: !!employeeId,
    })

    if (isLoading) {
        return <EmployeeProfileSkeleton />
    }

    if (error || !report) {
        return (
            <Card className="border-destructive">
                <CardContent className="pt-6">
                    <div className="flex items-center gap-2 text-destructive">
                        <AlertCircle className="h-5 w-5" />
                        <span>Failed to load employee data</span>
                    </div>
                </CardContent>
            </Card>
        )
    }

    const { employee, performance, attendance, topTasks, grade } = report

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <User className="h-8 w-8" />
                        {employee.full_name}
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        {employee.role} • {employee.branch_name || 'No Branch'}
                    </p>
                </div>

                {/* Performance Grade Badge */}
                <div className="text-center">
                    <div className={`text-5xl font-bold ${grade.color === 'green' ? 'text-green-600' :
                        grade.color === 'blue' ? 'text-blue-600' :
                            grade.color === 'yellow' ? 'text-yellow-600' :
                                grade.color === 'orange' ? 'text-orange-600' :
                                    'text-red-600'
                        }`}>
                        {grade.grade}
                    </div>
                    <Badge variant="outline" className="mt-1">
                        {grade.label}
                    </Badge>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <QuickStatCard
                    title="نقاط الشهر"
                    value={performance.total_points_earned}
                    icon={<Coins className="h-5 w-5 text-amber-500" />}
                    subtitle={`من ${performance.total_points_possible} متاح`}
                />
                <QuickStatCard
                    title="المهام المنجزة"
                    value={performance.tasks_completed}
                    icon={<CheckCircle2 className="h-5 w-5 text-green-500" />}
                    subtitle={`${performance.completion_percentage.toFixed(1)}% نسبة الإنجاز`}
                />
                <QuickStatCard
                    title="أيام الحضور"
                    value={attendance.days_present}
                    icon={<Calendar className="h-5 w-5 text-blue-500" />}
                    subtitle={`${attendance.attendance_rate.toFixed(1)}% معدل الحضور`}
                />
                <QuickStatCard
                    title="متوسط التقييم"
                    value={`${performance.avg_completion_rate.toFixed(0)}%`}
                    icon={<Star className="h-5 w-5 text-yellow-500" />}
                    subtitle="تقييم المهام"
                />
            </div>

            {/* Tabs */}
            <Tabs defaultValue="performance" className="space-y-4">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="performance">الأداء</TabsTrigger>
                    <TabsTrigger value="attendance">الحضور</TabsTrigger>
                    <TabsTrigger value="top-tasks">أفضل المهام</TabsTrigger>
                </TabsList>

                {/* Performance Tab */}
                <TabsContent value="performance" className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Target className="h-5 w-5" />
                                    ملخص المهام
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span>المهام المنجزة</span>
                                    <Badge variant="default" className="bg-green-600">
                                        {performance.tasks_completed}
                                    </Badge>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span>المهام المعلقة</span>
                                    <Badge variant="secondary">
                                        {performance.tasks_pending}
                                    </Badge>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span>نسبة الإنجاز</span>
                                        <span>{performance.completion_percentage.toFixed(1)}%</span>
                                    </div>
                                    <Progress value={performance.completion_percentage} />
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Trophy className="h-5 w-5 text-amber-500" />
                                    النقاط
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="text-center py-4">
                                    <div className="text-4xl font-bold text-amber-600">
                                        {performance.total_points_earned}
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        نقطة مكتسبة هذا الشهر
                                    </p>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span>من إجمالي</span>
                                        <span>{performance.total_points_possible} نقطة متاحة</span>
                                    </div>
                                    <Progress
                                        value={(performance.total_points_earned / Math.max(performance.total_points_possible, 1)) * 100}
                                        className="bg-amber-100"
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {/* Attendance Tab */}
                <TabsContent value="attendance" className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    الحضور
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-green-600">
                                    {attendance.days_present} يوم
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {attendance.attendance_rate.toFixed(1)}% معدل الحضور
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    التأخير
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-yellow-600">
                                    {attendance.days_late} يوم
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    متوسط {attendance.avg_delay_minutes.toFixed(0)} دقيقة
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    الغياب
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-red-600">
                                    {attendance.days_absent} يوم
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {attendance.punctuality_rate.toFixed(1)}% الالتزام
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {/* Top Tasks Tab */}
                <TabsContent value="top-tasks">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <TrendingUp className="h-5 w-5" />
                                أعلى 10 مهام قيمة
                            </CardTitle>
                            <CardDescription>
                                المهام الأكثر نقاطاً المنجزة هذا الشهر
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {topTasks.length === 0 ? (
                                <p className="text-center text-muted-foreground py-8">
                                    لا توجد مهام منجزة هذا الشهر
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {topTasks.map((task, index) => (
                                        <div
                                            key={task.id}
                                            className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${index === 0 ? 'bg-amber-500 text-white' :
                                                    index === 1 ? 'bg-gray-400 text-white' :
                                                        index === 2 ? 'bg-amber-700 text-white' :
                                                            'bg-muted text-muted-foreground'
                                                    }`}>
                                                    {index + 1}
                                                </div>
                                                <div>
                                                    <p className="font-medium">{task.title}</p>
                                                    <p className="text-sm text-muted-foreground">
                                                        تقييم: {task.completion_rate}%
                                                    </p>
                                                </div>
                                            </div>
                                            <Badge className="bg-green-600 hover:bg-green-700">
                                                <Star className="h-3 w-3 mr-1" />
                                                {task.actual_points_earned} نقطة
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}

// Quick Stat Card Component
function QuickStatCard({
    title,
    value,
    icon,
    subtitle,
}: {
    title: string
    value: string | number
    icon: React.ReactNode
    subtitle: string
}) {
    return (
        <Card>
            <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">{title}</p>
                        <p className="text-2xl font-bold">{value}</p>
                        <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
                    </div>
                    {icon}
                </div>
            </CardContent>
        </Card>
    )
}

// Skeleton Loader
function EmployeeProfileSkeleton() {
    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between">
                <div className="space-y-2">
                    <Skeleton className="h-9 w-64" />
                    <Skeleton className="h-4 w-40" />
                </div>
                <Skeleton className="h-20 w-20 rounded-lg" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} className="h-24" />
                ))}
            </div>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-64 w-full" />
        </div>
    )
}
