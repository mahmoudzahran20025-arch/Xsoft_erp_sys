'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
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
import { Button } from '@/components/ui/button'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { createBranch, updateBranch, Branch } from '@/lib/actions/branches'

// Zod schema for branch validation
const branchFormSchema = z.object({
    code: z
        .string()
        .min(2, 'Code must be at least 2 characters')
        .max(10, 'Code must be at most 10 characters')
        .regex(/^[A-Z0-9-]+$/i, 'Code must contain only letters, numbers, and hyphens')
        .transform((val) => val.toUpperCase()),
    name: z.string().min(1, 'Name is required'),
    status: z.enum(['active', 'inactive']).default('active'),
})

type BranchFormValues = z.infer<typeof branchFormSchema>

interface BranchDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    branch?: Branch | null // If provided, we're editing
    onSuccess?: () => void
}

export function BranchDialog({
    open,
    onOpenChange,
    branch,
    onSuccess,
}: BranchDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false)
    const isEditing = !!branch

    const form = useForm<BranchFormValues>({
        resolver: zodResolver(branchFormSchema),
        defaultValues: {
            code: '',
            name: '',
            status: 'active',
        },
    })

    // Reset form when branch changes (for edit mode)
    useEffect(() => {
        if (branch) {
            form.reset({
                code: branch.code,
                name: branch.name,
                status: branch.status,
            })
        } else {
            form.reset({
                code: '',
                name: '',
                status: 'active',
            })
        }
    }, [branch, form])

    const onSubmit = async (values: BranchFormValues) => {
        setIsSubmitting(true)
        try {
            let result
            if (isEditing && branch) {
                result = await updateBranch(branch.id, values)
            } else {
                result = await createBranch(values)
            }

            if (result.success) {
                toast.success(isEditing ? 'Branch updated successfully' : 'Branch created successfully')
                onOpenChange(false)
                form.reset()
                onSuccess?.()
            } else {
                toast.error(result.error || 'An error occurred')
            }
        } catch (error) {
            console.error('Error submitting branch:', error)
            toast.error('An unexpected error occurred')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Branch' : 'Add New Branch'}</DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? 'Update the branch details below.'
                            : 'Fill in the details to create a new branch.'}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="code"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Branch Code</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="e.g., ZAM, MAD"
                                            {...field}
                                            className="uppercase"
                                            disabled={isEditing} // Code shouldn't change in edit mode
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Branch Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Zamalek Branch" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="status"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Status</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select status" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="active">Active</SelectItem>
                                            <SelectItem value="inactive">Inactive</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Branch'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
