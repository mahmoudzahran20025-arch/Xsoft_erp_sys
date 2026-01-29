'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Loader2, DollarSign, AlertCircle, CheckCircle2, User } from 'lucide-react'
import { format } from 'date-fns'

import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { useUsers } from '@/lib/hooks/use-users'
import { useAuth } from '@/lib/providers/auth-provider'
import { toast } from 'sonner'
import { createPayrollTransaction } from '@/lib/actions/payroll' // We need to create this action

const formSchema = z.object({
    employee_id: z.string().min(1, 'Employee is required'),
    transaction_type: z.enum(['advance', 'penalty', 'bonus']),
    amount: z.coerce.number().min(0.01, 'Amount must be greater than 0'),
    notes: z.string().min(3, 'Description is required'),
    transaction_date: z.date(),
})

interface PayrollActionDialogProps {
    children?: React.ReactNode
    onSuccess?: () => void
}

export function PayrollActionDialog({ children, onSuccess }: PayrollActionDialogProps) {
    const [open, setOpen] = useState(false)
    const { user } = useAuth()
    const { data: employees = [], isLoading: loadingEmployees } = useUsers()

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            transaction_type: 'advance',
            amount: 0,
            notes: '',
            transaction_date: new Date(),
        },
    })

    const transactionType = form.watch('transaction_type')
    const isAdvance = transactionType === 'advance'

    async function onSubmit(values: z.infer<typeof formSchema>) {
        try {
            const result = await createPayrollTransaction({
                ...values,
                branch_id: user?.branch_id || '', // Should ideally come from selected employee or current context
            })

            if (result.success) {
                toast.success('Transaction recorded successfully')
                setOpen(false)
                form.reset()
                onSuccess?.()
            } else {
                toast.error(result.error || 'Failed to record transaction')
            }
        } catch (error) {
            console.error(error)
            toast.error('An unexpected error occurred')
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children || <Button variant="outline">Payroll Action</Button>}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Employee Financial Action</DialogTitle>
                    <DialogDescription>
                        Record a cash advance, penalty, or bonus for an employee.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

                        <FormField
                            control={form.control}
                            name="employee_id"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Employee</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select employee" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {employees.map((emp: any) => (
                                                <SelectItem key={emp.id} value={emp.id}>
                                                    {emp.full_name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="transaction_type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Action Type</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="advance">Cash Advance (Money Out)</SelectItem>
                                                <SelectItem value="penalty">Penalty (Deduction)</SelectItem>
                                                <SelectItem value="bonus">Bonus (Addition)</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Amount</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                <Input type="number" step="0.01" className="pl-9" {...field} />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {isAdvance && (
                            <div className="rounded-md bg-amber-50 p-4 text-sm text-amber-800 flex items-start gap-3 border border-amber-200">
                                <AlertCircle className="h-5 w-5 shrink-0" />
                                <div>
                                    <p className="font-medium">Cash Drawer Impact</p>
                                    <p className="mt-1">
                                        This will automatically create a <strong>Cash Expense</strong> document linked to the current shift to balance the drawer.
                                    </p>
                                </div>
                            </div>
                        )}

                        <FormField
                            control={form.control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Reason / Notes</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder={isAdvance ? "Reason for advance..." : "Reason for penalty/bonus..."}
                                            className="resize-none"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="mr-2 h-4 w-4" />
                                )}
                                Confirm Action
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
