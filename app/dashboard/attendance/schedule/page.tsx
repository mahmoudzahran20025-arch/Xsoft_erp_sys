'use client'

import * as React from 'react'
import { WeeklySchedule } from '@/components/attendance/weekly-schedule'
import {
    useWeeklySchedule,
    getCurrentWeekStart,
    getPreviousWeek,
    getNextWeek,
    getWeekEnd
} from '@/lib/hooks/use-weekly-schedule'
import { useAuth } from '@/lib/hooks/use-auth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useUsers } from '@/lib/hooks/use-users'
import { Calendar, Users } from 'lucide-react'
import { RequirePermission } from '@/components/auth/require-permission'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Filter } from 'lucide-react'

export default function AttendanceSchedulePage() {
    const { user } = useAuth()
    const { data: users = [] } = useUsers()

    // State
    const [selectedEmployeeId, setSelectedEmployeeId] = React.useState<string>('')
    const [weekStart, setWeekStart] = React.useState(() => getCurrentWeekStart())

    // If user is not admin/manager, show their own schedule
    const isManager = user?.role === 'Admin' || user?.role === 'Manager' || user?.role === 'OperationsManager'

    React.useEffect(() => {
        if (user && !isManager) {
            setSelectedEmployeeId(user.id)
        }
    }, [user, isManager])

    const { toast } = useToast()

    // Fetch schedule data with mutation
    const {
        data: scheduleData = [],
        isLoading,
        updateTemplate
    } = useWeeklySchedule({
        employeeId: selectedEmployeeId,
        weekStart,
    })

    // Get selected employee name
    const selectedEmployee = users.find(u => u.id === selectedEmployeeId)

    const handleSaveSchedule = async (changes: any[]) => {
        try {
            await updateTemplate.mutateAsync(changes)
            toast({
                title: "تم حفظ الجدول",
                description: "تم تحديث جدول الورديات بنجاح",
                variant: "default",
                className: "bg-green-50 border-green-200 text-green-800"
            })
        } catch (error) {
            toast({
                title: "خطأ في الحفظ",
                description: "حدث خطأ أثناء حفظ الجدول. يرجى المحاولة مرة أخرى.",
                variant: "destructive"
            })
        }
    }

    const handleToday = () => {
        setWeekStart(getCurrentWeekStart())
    }

    return (
        <RequirePermission permission="attendance.read">
            <div className="space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Calendar className="h-6 w-6" />
                        جدول الحضور الأسبوعي
                    </h1>
                    <p className="text-muted-foreground">
                        عرض الورديات المجدولة وحالة الحضور
                    </p>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={handleToday}>
                            <Filter className="h-4 w-4 ml-2" />
                            الأسبوع الحالي
                        </Button>
                    </div>
                </div>

                {/* Employee Selector (Managers only) */}
                {isManager && (
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                اختر الموظف
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Select
                                value={selectedEmployeeId}
                                onValueChange={setSelectedEmployeeId}
                            >
                                <SelectTrigger className="w-full md:w-[300px]">
                                    <SelectValue placeholder="اختر موظف لعرض جدوله" />
                                </SelectTrigger>
                                <SelectContent>
                                    {users
                                        .filter(u => u.role !== 'Admin')
                                        .map(employee => (
                                            <SelectItem key={employee.id} value={employee.id}>
                                                {employee.full_name} - {employee.role}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </CardContent>
                    </Card>
                )}

                {/* Weekly Schedule */}
                {selectedEmployeeId ? (
                    <WeeklySchedule
                        employeeName={selectedEmployee?.full_name}
                        scheduleData={scheduleData}
                        weekStart={weekStart}
                        onPreviousWeek={() => setWeekStart(getPreviousWeek(weekStart))}
                        onNextWeek={() => setWeekStart(getNextWeek(weekStart))}
                        isLoading={isLoading}
                        readOnly={!isManager}
                        onSave={handleSaveSchedule}
                    />
                ) : (
                    <Card>
                        <CardContent className="py-12 text-center text-muted-foreground">
                            <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p>اختر موظف لعرض الجدول الأسبوعي</p>
                        </CardContent>
                    </Card>
                )}

                {/* Quick Stats */}
                {scheduleData.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <StatCard
                            label="أيام الحضور"
                            value={scheduleData.filter(d => d.status === 'present' || d.status === 'late').length}
                            total={7}
                            color="text-green-600"
                        />
                        <StatCard
                            label="التأخيرات"
                            value={scheduleData.filter(d => d.status === 'late').length}
                            total={7}
                            color="text-yellow-600"
                        />
                        <StatCard
                            label="الغياب"
                            value={scheduleData.filter(d => d.status === 'absent').length}
                            total={7}
                            color="text-red-600"
                        />
                        <StatCard
                            label="الإجازات"
                            value={scheduleData.filter(d => d.scheduled_shift === 'off').length}
                            total={7}
                            color="text-blue-600"
                        />
                    </div>
                )}
            </div>
        </RequirePermission>
    )
}

// Stat Card Component
function StatCard({
    label,
    value,
    total,
    color
}: {
    label: string
    value: number
    total: number
    color: string
}) {
    return (
        <Card>
            <CardContent className="pt-4">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className={`text-2xl font-bold ${color}`}>
                    {value} <span className="text-sm font-normal text-muted-foreground">/ {total}</span>
                </p>
            </CardContent>
        </Card>
    )
}
