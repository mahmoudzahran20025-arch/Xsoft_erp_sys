'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import * as z from 'zod'
import { format } from 'date-fns'
import { Calendar as CalendarIcon, Loader2, DollarSign, FileText, Building, CreditCard, CheckCircle2, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { createDocument } from '@/lib/actions/documents'
import { toast } from 'sonner'
import { useBranches } from '@/lib/hooks/use-branches'
import { useAuth } from '@/lib/providers/auth-provider'

const formSchema = z.object({
    document_type: z.enum(['expense', 'receipt', 'invoice']),
    document_date: z.date(),
    branch_id: z.string().min(1, 'Branch is required'),
    amount: z.coerce.number().min(0.01, 'Amount must be greater than 0'),
    payment_method: z.string().min(1, 'Payment method is required'),
    category: z.string().min(1, 'Category is required'),
    notes: z.string().optional(),
    external_reference: z.string().optional(),
})

interface FinancialDocumentFormProps {
    onCancel?: () => void
    defaultType?: 'expense' | 'receipt'
}

export function FinancialDocumentForm({ onCancel, defaultType = 'expense' }: FinancialDocumentFormProps) {
    const router = useRouter()
    const { user } = useAuth()
    const { data: branches = [] } = useBranches()
    const [saveAction, setSaveAction] = useState<'close' | 'new'>('close')
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Setup Form
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            document_type: defaultType,
            document_date: new Date(),
            branch_id: user?.branch_id || '',
            amount: 0,
            payment_method: 'cash',
            category: 'operational',
            notes: '',
            external_reference: '',
        },
    })

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsSubmitting(true)
        try {
            // Map form values to createDocument payload
            // Note: We send empty items []
            const payload = {
                document_type: values.document_type,
                document_date: values.document_date,
                branch_id: values.branch_id,
                total_amount: values.amount,
                payment_method: values.payment_method,
                notes: `${values.category.toUpperCase()} - ${values.notes || ''}`, // Prepend category to notes for now until we have dedicated col
                external_reference: values.external_reference,
                items: [] // Explicitly empty
            }

            const result = await createDocument(payload)

            if (result.success) {
                toast.success(`${values.document_type.toUpperCase()} recorded successfully`)

                if (saveAction === 'new') {
                    // Reset fields for next entry but keep context keys
                    form.reset({
                        document_type: values.document_type,
                        document_date: values.document_date,
                        branch_id: values.branch_id,
                        amount: 0,
                        payment_method: values.payment_method,
                        category: values.category,
                        notes: '',
                        external_reference: '',
                    })
                    // Optional: Focus amount field?
                } else {
                    if (result.data?.id) {
                        router.push(`/dashboard/documents/${result.data.id}`)
                    } else {
                        router.push('/dashboard/documents')
                    }
                }
            } else {
                toast.error(result.error || 'Failed to create record')
            }
        } catch (error) {
            console.error(error)
            toast.error('An unexpected error occurred')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Card className="w-full max-w-2xl mx-auto border-0 shadow-2xl bg-gradient-to-br from-white to-slate-50 overflow-hidden">
            <CardHeader className="bg-slate-900 text-white p-8">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm">
                        <DollarSign className="w-6 h-6 text-emerald-400" />
                    </div>
                    <div>
                        <CardTitle className="text-xl">Financial Record</CardTitle>
                        <CardDescription className="text-slate-400">Record expenses, bills, or miscellaneous receipts</CardDescription>
                    </div>
                </div>
            </CardHeader>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)}>
                    <CardContent className="p-8 space-y-6">

                        {/* Type & Amount Row */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="document_type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Record Type</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger className="h-12 border-slate-200">
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="expense">Expense (Out)</SelectItem>
                                                <SelectItem value="receipt">Receipt (In)</SelectItem>
                                                <SelectItem value="invoice">invoice (Bill)</SelectItem>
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
                                        <FormLabel className="text-emerald-700 font-bold">Total Amount</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <DollarSign className="absolute left-3 top-3.5 h-5 w-5 text-emerald-600" />
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    {...field}
                                                    className="pl-10 h-12 text-lg font-bold border-emerald-100 bg-emerald-50/50 focus:border-emerald-500 focus:ring-emerald-200"
                                                />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {/* Date & Branch Row */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="document_date"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel>Date</FormLabel>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <FormControl>
                                                    <Button
                                                        variant={"outline"}
                                                        className={cn(
                                                            "h-12 w-full pl-3 text-left font-normal border-slate-200",
                                                            !field.value && "text-muted-foreground"
                                                        )}
                                                    >
                                                        {field.value ? (
                                                            format(field.value, "PPP")
                                                        ) : (
                                                            <span>Pick a date</span>
                                                        )}
                                                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                    </Button>
                                                </FormControl>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0" align="start">
                                                <Calendar
                                                    mode="single"
                                                    selected={field.value}
                                                    onSelect={field.onChange}
                                                    disabled={(date) =>
                                                        date > new Date() || date < new Date("1900-01-01")
                                                    }
                                                    initialFocus
                                                />
                                            </PopoverContent>
                                        </Popover>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="branch_id"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Branch / Cost Center</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!user?.permissions?.includes('admin') && !!user?.branch_id}>
                                            <FormControl>
                                                <SelectTrigger className="h-12 border-slate-200">
                                                    <SelectValue placeholder="Select branch" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {branches.map((branch: any) => (
                                                    <SelectItem key={branch.id} value={branch.id}>
                                                        {branch.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {/* Category & Payment Method */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Category</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger className="h-12 border-slate-200">
                                                    <SelectValue placeholder="Select category" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="operational">Operational</SelectItem>
                                                <SelectItem value="maintenance">Maintenance</SelectItem>
                                                <SelectItem value="utilities">Utilities</SelectItem>
                                                <SelectItem value="supplies">Supplies</SelectItem>
                                                <SelectItem value="payroll">Payroll / Labor</SelectItem>
                                                <SelectItem value="marketing">Marketing</SelectItem>
                                                <SelectItem value="other">Other</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="payment_method"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Payment Method</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger className="h-12 border-slate-200">
                                                    <SelectValue placeholder="Select method" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="cash">Cash (Drawer)</SelectItem>
                                                <SelectItem value="petty_cash">Petty Cash</SelectItem>
                                                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                                <SelectItem value="check">Check</SelectItem>
                                                <SelectItem value="credit">Credit Card</SelectItem>
                                                <SelectItem value="on_account">On Account (Credit)</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="external_reference"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Reference Number (Optional)</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Receipt # / Invoice #" {...field} className="h-12 border-slate-200" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description / Notes</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Details describing the expense..."
                                            className="resize-none min-h-[100px] border-slate-200"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                    </CardContent>

                    <CardFooter className="bg-slate-50 p-8 border-t flex flex-col md:flex-row justify-between gap-4">
                        <Button
                            type="button"
                            variant="outline"
                            size="lg"
                            onClick={onCancel}
                            disabled={isSubmitting}
                            className="w-full md:w-32"
                        >
                            Cancel
                        </Button>
                        <div className="flex gap-4 w-full md:w-auto">
                            <Button
                                type="submit"
                                size="lg"
                                variant="outline"
                                disabled={isSubmitting}
                                onClick={() => setSaveAction('new')}
                                className="flex-1 md:flex-none border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            >
                                {isSubmitting && saveAction === 'new' ? (
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                ) : (
                                    <Plus className="mr-2 h-5 w-5" />
                                )}
                                Save & Add Another
                            </Button>
                            <Button
                                type="submit"
                                size="lg"
                                disabled={isSubmitting}
                                onClick={() => setSaveAction('close')}
                                className="flex-1 md:flex-none bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-200"
                            >
                                {isSubmitting && saveAction === 'close' ? (
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="mr-2 h-5 w-5" />
                                )}
                                Save & Close
                            </Button>
                        </div>
                    </CardFooter>
                </form>
            </Form>
        </Card>
    )
}
