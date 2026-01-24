'use client'

import * as React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
    ChevronLeft,
    ChevronRight,
    Sun,
    Sunset,
    Moon,
    Palmtree,
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Clock,
    Edit,
    Save,
    X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { AttendanceAdjustmentDialog } from './attendance-adjustment-dialog'

// ============================================================================
// TYPES
// ============================================================================

export interface DaySchedule {
    date: string                // YYYY-MM-DD
    scheduled_shift: 'morning' | 'between' | 'night' | 'off' | null
    status: 'present' | 'late' | 'absent' | 'excused' | 'scheduled' | null
    delay_minutes: number | null
    check_in_time: string | null
    check_out_time: string | null
    total_hours_worked: number | null
    // Governance
    attendance_id: string | null
    manager_notes?: string | null
    penalty_status?: 'none' | 'warning' | 'deduction' | null
    penalty_amount?: number | null
}

export interface WeeklyScheduleProps {
    employeeId?: string
    employeeName?: string
    scheduleData: DaySchedule[]
    weekStart: string           // YYYY-MM-DD (Saturday)
    onPreviousWeek?: () => void
    onNextWeek?: () => void
    isLoading?: boolean
    readOnly?: boolean
    onSave?: (schedules: any[]) => Promise<void>
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DAYS_AR = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']
const DAYS_EN = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']

const SHIFT_CONFIG = {
    morning: {
        label: 'صباحية',
        labelEn: 'Morning',
        icon: Sun,
        color: 'bg-amber-100 text-amber-800 border-amber-300',
        emoji: '🌅',
        defaultStart: '09:00',
        defaultEnd: '17:00'
    },
    between: {
        label: 'متوسطة',
        labelEn: 'Between',
        icon: Sunset,
        color: 'bg-orange-100 text-orange-800 border-orange-300',
        emoji: '🌆',
        defaultStart: '12:00',
        defaultEnd: '20:00'
    },
    night: {
        label: 'ليلية',
        labelEn: 'Night',
        icon: Moon,
        color: 'bg-indigo-100 text-indigo-800 border-indigo-300',
        emoji: '🌙',
        defaultStart: '16:00',
        defaultEnd: '00:00'
    },
    off: {
        label: 'إجازة',
        labelEn: 'Off',
        icon: Palmtree,
        color: 'bg-gray-100 text-gray-600 border-gray-300',
        emoji: '🏖️',
        defaultStart: null,
        defaultEnd: null
    },
}

const STATUS_CONFIG = {
    present: { label: 'حاضر', icon: CheckCircle2, color: 'text-green-600', bgColor: 'bg-green-50 border-green-200' },
    late: { label: 'متأخر', icon: AlertTriangle, color: 'text-yellow-600', bgColor: 'bg-yellow-50 border-yellow-200' },
    absent: { label: 'غائب', icon: XCircle, color: 'text-red-600', bgColor: 'bg-red-50 border-red-200' },
    excused: { label: 'معذور', icon: Clock, color: 'text-blue-600', bgColor: 'bg-blue-50 border-blue-200' },
    scheduled: { label: 'مجدول', icon: Clock, color: 'text-gray-500', bgColor: 'bg-gray-50 border-gray-200' },
}

// ============================================================================
// COMPONENT
// ============================================================================

export function WeeklySchedule({
    employeeName,
    scheduleData,
    weekStart,
    onPreviousWeek,
    onNextWeek,
    isLoading = false,
    readOnly = true,
    onSave
}: WeeklyScheduleProps) {

    const [isEditing, setIsEditing] = React.useState(false)
    const [edits, setEdits] = React.useState<Record<string, { shift: string, start?: string, end?: string }>>({})

    // Initialize edits when entering edit mode or data changes
    React.useEffect(() => {
        if (!isEditing) {
            setEdits({})
        }
    }, [isEditing, scheduleData])

    // Governance Dialog State
    const [adjustmentData, setAdjustmentData] = React.useState<any>(null)
    const [isAdjustmentOpen, setIsAdjustmentOpen] = React.useState(false)

    const handleAdjustmentClick = (dayInfo: DaySchedule) => {
        if (!dayInfo.attendance_id) return // Can only adjust existing records for now

        // Construct partial Attendance object for the dialog
        const partialAttendance = {
            id: dayInfo.attendance_id,
            attendance_date: new Date(dayInfo.date),
            check_in_time: dayInfo.check_in_time ? new Date(dayInfo.check_in_time) : null,
            check_out_time: dayInfo.check_out_time ? new Date(dayInfo.check_out_time) : null,
            status: dayInfo.status || 'present',
            notes: null, // We might not have this in DaySchedule yet, assume null or need to fetch
            manager_notes: dayInfo.manager_notes,
            penalty_status: dayInfo.penalty_status,
            penalty_amount: dayInfo.penalty_amount,
        }

        setAdjustmentData(partialAttendance)
        setIsAdjustmentOpen(true)
    }

    const handleSave = async () => {
        if (!onSave) return

        // Transform edits to API format
        const changes = Object.entries(edits).map(([dayIndexStr, data]) => {
            const dayIndex = parseInt(dayIndexStr)
            const shiftType = data.shift as keyof typeof SHIFT_CONFIG

            // Map dayIndex (0-6) relative to Saturday start to DB day_of_week
            // If weekStart is Saturday: 0->Sat(6), 1->Sun(0), ...
            const weekStartDate = new Date(weekStart)
            const targetDate = new Date(weekStartDate)
            targetDate.setDate(weekStartDate.getDate() + dayIndex)
            const dayOfWeek = targetDate.getDay() // 0-6 Sun-Sat

            return {
                day_of_week: dayOfWeek,
                shift_type: shiftType === 'night' ? 'evening' : shiftType, // API uses 'evening', UI uses 'night'? aligning to API: 'evening'
                start_time: data.start,
                end_time: data.end,
                is_off: shiftType === 'off'
            }
        })

        // Also include unchanged days to ensure full week template is consistent?
        // API upserts, so partial is fine.

        await onSave(changes)
        setIsEditing(false)
    }

    const cancelEdit = () => {
        setIsEditing(false)
        setEdits({})
    }

    // Parse week start date
    const weekStartDate = new Date(weekStart)
    const weekEndDate = new Date(weekStartDate)
    weekEndDate.setDate(weekStartDate.getDate() + 6)

    // Format week range
    const formatDate = (d: Date) => d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })
    const weekRange = `${formatDate(weekStartDate)} - ${formatDate(weekEndDate)}`

    // Map data to days
    const getDayData = (dayIndex: number) => {
        const targetDate = new Date(weekStartDate)
        targetDate.setDate(weekStartDate.getDate() + dayIndex)
        const dateStr = targetDate.toISOString().split('T')[0]
        const original = scheduleData.find(d => d.date === dateStr)

        const edit = edits[dayIndex]

        if (isEditing && edit) {
            return {
                ...original,
                scheduled_shift: edit.shift as any,
                // We might want to show edited start/end times visually too
            }
        }
        return original || null
    }

    const updateEdit = (dayIndex: number, field: string, value: string) => {
        setEdits(prev => {
            const current = prev[dayIndex] || {
                shift: getDayData(dayIndex)?.scheduled_shift || 'off'
            }

            if (field === 'shift') {
                const config = SHIFT_CONFIG[value as keyof typeof SHIFT_CONFIG]
                return {
                    ...prev,
                    [dayIndex]: {
                        ...current,
                        shift: value,
                        start: config.defaultStart || undefined,
                        end: config.defaultEnd || undefined
                    }
                }
            }

            return {
                ...prev,
                [dayIndex]: { ...current, [field]: value }
            }
        })
    }

    if (isLoading) {
        return <WeeklyScheduleSkeleton />
    }

    return (
        <Card>
            <CardHeader className="pb-3 border-b">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                        {employeeName ? `جدول ${employeeName}` : 'الجدول الأسبوعي'}
                        {isEditing && <Badge variant="secondary" className="animate-pulse">وضع التعديل</Badge>}
                    </CardTitle>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        {!readOnly && !isEditing && (
                            <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
                                <Edit className="h-4 w-4 ml-2" />
                                تعديل الجدول
                            </Button>
                        )}

                        {isEditing && (
                            <>
                                <Button variant="ghost" size="sm" onClick={cancelEdit}>
                                    <X className="h-4 w-4 ml-2" />
                                    إلغاء
                                </Button>
                                <Button size="sm" onClick={handleSave}>
                                    <Save className="h-4 w-4 ml-2" />
                                    حفظ التغييرات
                                </Button>
                            </>
                        )}

                        <div className="h-6 w-px bg-border mx-2" />

                        {/* Week Navigation */}
                        <div className="flex items-center gap-1">
                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={onPreviousWeek} disabled={!onPreviousWeek}>
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                            <span className="text-sm font-medium w-[120px] text-center">{weekRange}</span>
                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={onNextWeek} disabled={!onNextWeek}>
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="p-4 text-right text-sm font-medium text-muted-foreground w-[100px]">اليوم</th>
                                {DAYS_AR.map((day, idx) => (
                                    <th key={idx} className="p-3 text-center min-w-[140px] border-l last:border-l-0">
                                        <div className="font-semibold text-sm">{day}</div>
                                        <div className="text-xs text-muted-foreground font-normal">{DAYS_EN[idx]}</div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {/* Shift Row */}
                            <tr>
                                <td className="p-4 text-sm font-medium text-muted-foreground bg-muted/20">الوردية</td>
                                {DAYS_AR.map((_, idx) => {
                                    const dayInfo = getDayData(idx)
                                    const shift = dayInfo?.scheduled_shift || 'off' // Default to off if null
                                    const config = SHIFT_CONFIG[shift as keyof typeof SHIFT_CONFIG] || SHIFT_CONFIG.off

                                    return (
                                        <td key={idx} className="p-2 border-l last:border-l-0 align-top">
                                            {isEditing ? (
                                                <div className="space-y-2">
                                                    <Select
                                                        value={edits[idx]?.shift || shift}
                                                        onValueChange={(val) => updateEdit(idx, 'shift', val)}
                                                    >
                                                        <SelectTrigger className="h-8 text-xs w-full">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="morning">صباحي</SelectItem>
                                                            <SelectItem value="between">مسائي</SelectItem> {/* 'between' mapping to evening/between UI term? */}
                                                            <SelectItem value="night">ليلي</SelectItem>
                                                            <SelectItem value="off">إجازة</SelectItem>
                                                        </SelectContent>
                                                    </Select>

                                                    {(edits[idx]?.shift || shift) !== 'off' && (
                                                        <div className="flex gap-1">
                                                            <Input
                                                                className="h-7 text-[10px] px-1 text-center"
                                                                placeholder="Start"
                                                                defaultValue={config.defaultStart || ''} // Note: this might not update dynamically correctly without value prop
                                                                // Better to use state for inputs
                                                                value={edits[idx]?.start || '09:00'} // Simplify: assume default if not set
                                                                onChange={(e) => updateEdit(idx, 'start', e.target.value)}
                                                            />
                                                            <span className="text-muted-foreground self-center">:</span>
                                                            <Input
                                                                className="h-7 text-[10px] px-1 text-center"
                                                                placeholder="End"
                                                                defaultValue={config.defaultEnd || ''}
                                                                value={edits[idx]?.end || '17:00'}
                                                                onChange={(e) => updateEdit(idx, 'end', e.target.value)}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center gap-1 min-h-[40px] justify-center">
                                                    <Badge variant="outline" className={cn("text-xs font-normal", config.color)}>
                                                        {config.emoji} {config.label}
                                                    </Badge>
                                                </div>
                                            )}
                                        </td>
                                    )
                                })}
                            </tr>

                            {/* Status Row */}
                            <tr>
                                <td className="p-4 text-sm font-medium text-muted-foreground bg-muted/20">الحالة</td>
                                {DAYS_AR.map((_, idx) => {
                                    const dayInfo = getDayData(idx)
                                    const status = dayInfo?.status
                                    const config = status ? STATUS_CONFIG[status] : null

                                    if (isEditing) {
                                        return <td key={idx} className="p-2 border-l last:border-l-0 text-center text-xs text-muted-foreground">-</td>
                                    }

                                    return (
                                        <td key={idx} className={cn("p-2 border-l last:border-l-0", dayInfo?.attendance_id && !isEditing ? "cursor-pointer hover:bg-muted/50" : "")}
                                            onClick={() => dayInfo?.attendance_id && !isEditing && handleAdjustmentClick(dayInfo)}>
                                            <div className="flex flex-col items-center justify-center min-h-[40px] gap-1">
                                                {config ? (
                                                    <>
                                                        <config.icon className={cn("h-4 w-4", config.color)} />
                                                        <span className={cn("text-xs font-medium", config.color)}>{config.label}</span>
                                                        {dayInfo?.delay_minutes && dayInfo.delay_minutes > 0 ? (
                                                            <span className="text-[10px] text-red-500 font-bold">+{dayInfo.delay_minutes}د</span>
                                                        ) : null}
                                                        {dayInfo?.penalty_status && dayInfo.penalty_status !== 'none' && (
                                                            <span className="text-[10px] text-orange-600 font-bold px-1 rounded bg-orange-100">
                                                                {dayInfo.penalty_status === 'warning' ? '⚠️' : '🔻'}
                                                            </span>
                                                        )}
                                                    </>
                                                ) : <span className="text-muted-foreground">-</span>}
                                            </div>
                                        </td>
                                    )
                                })}
                            </tr>

                            {/* Check In/Out Row */}
                            {!isEditing && (
                                <tr>
                                    <td className="p-4 text-sm font-medium text-muted-foreground bg-muted/20">البصمة</td>
                                    {DAYS_AR.map((_, idx) => {
                                        const dayInfo = getDayData(idx)
                                        const inTime = dayInfo?.check_in_time ? new Date(dayInfo.check_in_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '--'
                                        const outTime = dayInfo?.check_out_time ? new Date(dayInfo.check_out_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '--'

                                        return (
                                            <td key={idx} className="p-2 border-l last:border-l-0 text-center">
                                                <div className="text-[10px] text-muted-foreground dir-ltr font-mono">
                                                    <div>In: {inTime}</div>
                                                    <div>Out: {outTime}</div>
                                                </div>
                                            </td>
                                        )
                                    })}
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </CardContent>

            <AttendanceAdjustmentDialog
                open={isAdjustmentOpen}
                onOpenChange={setIsAdjustmentOpen}
                attendance={adjustmentData}
                onSuccess={() => {
                    setIsAdjustmentOpen(false)
                    if (onNextWeek && onPreviousWeek) {
                        // A hacky way to refresh parent might be needed if no onRefresh prop, but server actions usually revalidate path.
                    }
                }}
            />
        </Card>
    )
}

function WeeklyScheduleSkeleton() {
    return (
        <Card>
            <CardHeader className="pb-3 border-b">
                <div className="flex justify-between items-center">
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-8 w-32" />
                </div>
            </CardHeader>
            <CardContent className="p-6">
                <div className="grid grid-cols-8 gap-4">
                    {[...Array(8)].map((_, i) => (
                        <Skeleton key={i} className="h-32 w-full rounded-lg" />
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}

export default WeeklySchedule
