'use client'

import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { clientApi } from '@/lib/client-api'
import { useAuth } from '@clerk/nextjs'
import { toast } from 'sonner'
import { Loader2, Users, Coins } from 'lucide-react'

// ============================================================================
// SCHEMA
// ============================================================================

const bulkTaskSchema = z.object({
    title: z.string().min(1, 'العنوان مطلوب'),
    description: z.string().optional(),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
    task_value: z.coerce.number().min(0).max(500).default(70),
    due_date: z.string().optional(),
    branch_id: z.string().optional(),
    employee_ids: z.array(z.string()).min(1, 'اختر موظف واحد على الأقل'),
})

type BulkTaskFormValues = z.infer<typeof bulkTaskSchema>

// ============================================================================
// COMPONENT
// ============================================================================

interface BulkTaskAssignmentProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    employees: Array<{ id: string; full_name: string; role: string; branch_id?: string }>
    branches: Array<{ id: string; name: string }>
    onSuccess?: () => void
}

export function BulkTaskAssignment({
    open,
    onOpenChange,
    employees,
    branches,
    onSuccess,
}: BulkTaskAssignmentProps) {
    const queryClient = useQueryClient()
    const { getToken } = useAuth()
    const [selectAll, setSelectAll] = React.useState(false)
    const [branchFilter, setBranchFilter] = React.useState<string>('all')

    const form = useForm<BulkTaskFormValues>({
        resolver: zodResolver(bulkTaskSchema),
        defaultValues: {
            title: '',
            description: '',
            priority: 'medium',
            task_value: 70,
            due_date: '',
            employee_ids: [],
        },
    })

    // Mutation for batch task creation
    const { mutate: createBatch, isPending } = useMutation({
        mutationFn: async (data: BulkTaskFormValues) => {
            const tasks = data.employee_ids.map(empId => ({
                title: data.title,
                description: data.description,
                priority: data.priority,
                task_value: data.task_value,
                due_date: data.due_date,
                assigned_to: empId,
                branch_id: data.branch_id,
            }))

            const token = await getToken()
            const response = await clientApi.post('/api/tasks/batch', { tasks }, token)
            if (!response.success) {
                throw new Error(response.error?.message || 'فشل في إنشاء المهام')
            }
            return response.data
        },
        onSuccess: (data: any) => {
            toast.success(`تم إنشاء ${data.created || 0} مهمة بنجاح`)
            queryClient.invalidateQueries({ queryKey: ['tasks'] })
            form.reset()
            setSelectAll(false)
            onOpenChange(false)
            onSuccess?.()
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })

    // Filter employees by branch
    const filteredEmployees = React.useMemo(() => {
        if (branchFilter === 'all') return employees
        return employees.filter(e => e.branch_id === branchFilter)
    }, [employees, branchFilter])

    // Handle select all
    const handleSelectAll = (checked: boolean) => {
        setSelectAll(checked)
        const ids = checked ? filteredEmployees.map(e => e.id) : []
        form.setValue('employee_ids', ids)
    }

    // Handle individual selection
    const handleEmployeeToggle = (empId: string, checked: boolean) => {
        const current = form.getValues('employee_ids')
        const updated = checked
            ? [...current, empId]
            : current.filter(id => id !== empId)
        form.setValue('employee_ids', updated)
        setSelectAll(updated.length === filteredEmployees.length)
    }

    const selectedCount = form.watch('employee_ids').length

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        تعيين مهمة جماعية
                    </DialogTitle>
                    <DialogDescription>
                        تعيين نفس المهمة لعدة موظفين دفعة واحدة
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(data => createBatch(data))} className="space-y-4">
                        {/* Task Title */}
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>عنوان المهمة</FormLabel>
                                    <FormControl>
                                        <Input placeholder="مثال: تنظيف المعدات اليومي" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Description */}
                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>الوصف (اختياري)</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="تفاصيل إضافية..."
                                            rows={2}
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Priority & Points */}
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="priority"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>الأولوية</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="low">منخفضة</SelectItem>
                                                <SelectItem value="medium">متوسطة</SelectItem>
                                                <SelectItem value="high">عالية</SelectItem>
                                                <SelectItem value="urgent">عاجلة</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="task_value"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="flex items-center gap-1">
                                            <Coins className="h-4 w-4" />
                                            النقاط
                                        </FormLabel>
                                        <FormControl>
                                            <Input type="number" min={0} max={500} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {/* Due Date */}
                        <FormField
                            control={form.control}
                            name="due_date"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>تاريخ الاستحقاق (اختياري)</FormLabel>
                                    <FormControl>
                                        <Input type="date" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Branch Filter */}
                        <div className="space-y-2">
                            <Label>Filter by Branch</Label>
                            <Select value={branchFilter} onValueChange={setBranchFilter}>
                                <SelectTrigger>
                                    <SelectValue placeholder="All Branches" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Branches</SelectItem>
                                    {branches.map(branch => (
                                        <SelectItem key={branch.id} value={branch.id}>
                                            {branch.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Employee Selection */}
                        <FormField
                            control={form.control}
                            name="employee_ids"
                            render={() => (
                                <FormItem>
                                    <div className="flex items-center justify-between">
                                        <FormLabel>اختر الموظفين</FormLabel>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="secondary">
                                                {selectedCount} مختار
                                            </Badge>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleSelectAll(!selectAll)}
                                            >
                                                {selectAll ? 'إلغاء الكل' : 'تحديد الكل'}
                                            </Button>
                                        </div>
                                    </div>

                                    <ScrollArea className="h-[200px] border rounded-md p-3">
                                        <div className="space-y-2">
                                            {filteredEmployees.map(employee => {
                                                const isSelected = form.watch('employee_ids').includes(employee.id)
                                                return (
                                                    <div
                                                        key={employee.id}
                                                        className="flex items-center gap-3 p-2 rounded hover:bg-muted/50"
                                                    >
                                                        <Checkbox
                                                            checked={isSelected}
                                                            onCheckedChange={(checked) =>
                                                                handleEmployeeToggle(employee.id, !!checked)
                                                            }
                                                        />
                                                        <div className="flex-1">
                                                            <p className="font-medium text-sm">{employee.full_name}</p>
                                                            <p className="text-xs text-muted-foreground">{employee.role}</p>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                            {filteredEmployees.length === 0 && (
                                                <p className="text-center text-muted-foreground py-4">
                                                    لا يوجد موظفين
                                                </p>
                                            )}
                                        </div>
                                    </ScrollArea>
                                    <FormDescription>
                                        سيتم إنشاء مهمة منفصلة لكل موظف محدد
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Submit */}
                        <div className="flex justify-end gap-2 pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={isPending}
                            >
                                إلغاء
                            </Button>
                            <Button type="submit" disabled={isPending || selectedCount === 0}>
                                {isPending ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        جاري الإنشاء...
                                    </>
                                ) : (
                                    <>إنشاء {selectedCount} مهمة</>
                                )}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

export default BulkTaskAssignment
