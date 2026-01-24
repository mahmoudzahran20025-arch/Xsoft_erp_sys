'use client'

/**
 * Add User Dialog (V2)
 * 
 * Uses TanStack Query for mutations and proper cache invalidation.
 */

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Plus, Loader2 } from 'lucide-react'
import { useCreateUser } from '@/lib/hooks/use-users'
import { useBranches } from '@/lib/hooks/use-branches'

// ============================================================================
// VALIDATION SCHEMA
// ============================================================================

import { CreateUserSchema } from '@/shared/schemas/users'

// Extend the shared schema to enforce branch selection in this specific UI form
const addUserFormSchema = CreateUserSchema.extend({
    branch_id: z.string().min(1, 'Please select a branch'),
    // Override validation constraint message if needed, or keep shared one
})

type CreateUserFormValues = z.infer<typeof addUserFormSchema>

// ============================================================================
// COMPONENT
// ============================================================================

const ACTIVE_BRANCH_FILTER = { status: 'active' } as const

export function AddUserDialogV2() {
    const [open, setOpen] = useState(false)

    const createUser = useCreateUser()
    const { data: branches = [], isLoading: branchesLoading } = useBranches(ACTIVE_BRANCH_FILTER)

    const form = useForm<CreateUserFormValues>({
        resolver: zodResolver(addUserFormSchema),
        defaultValues: {
            full_name: '',
            email: '',
            role: 'Staff',
            branch_id: '',
            hourly_rate: 0,
        },
    })

    const onSubmit = async (values: CreateUserFormValues) => {
        try {
            await createUser.mutateAsync(values)
            setOpen(false)
            form.reset()
        } catch {
            // Error is handled by the mutation's onError
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add User
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)}>
                        <DialogHeader>
                            <DialogTitle>Add New User</DialogTitle>
                            <DialogDescription>
                                Create a new user account. They will be active immediately.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="grid gap-4 py-4">
                            <FormField
                                control={form.control}
                                name="full_name"
                                render={({ field }) => (
                                    <FormItem className="grid grid-cols-4 items-center gap-4">
                                        <FormLabel className="text-right">Name</FormLabel>
                                        <div className="col-span-3">
                                            <FormControl>
                                                <Input placeholder="John Doe" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </div>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem className="grid grid-cols-4 items-center gap-4">
                                        <FormLabel className="text-right">Email</FormLabel>
                                        <div className="col-span-3">
                                            <FormControl>
                                                <Input type="email" placeholder="john@example.com" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </div>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="role"
                                render={({ field }) => (
                                    <FormItem className="grid grid-cols-4 items-center gap-4">
                                        <FormLabel className="text-right">Role</FormLabel>
                                        <div className="col-span-3">
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select role" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="Admin">Admin</SelectItem>
                                                    <SelectItem value="Manager">Manager</SelectItem>
                                                    <SelectItem value="OperationsManager">Operations Manager</SelectItem>
                                                    <SelectItem value="FinanceManager">Finance Manager</SelectItem>
                                                    <SelectItem value="HRManager">HR Manager</SelectItem>
                                                    <SelectItem value="Cashier">Cashier</SelectItem>
                                                    <SelectItem value="Staff">Staff</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </div>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="branch_id"
                                render={({ field }) => (
                                    <FormItem className="grid grid-cols-4 items-center gap-4">
                                        <FormLabel className="text-right">Branch</FormLabel>
                                        <div className="col-span-3">
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder={branchesLoading ? "Loading..." : "Select branch"} />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {branches.map((branch) => (
                                                        <SelectItem key={branch.id} value={branch.id}>
                                                            {branch.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </div>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="hourly_rate"
                                render={({ field }) => (
                                    <FormItem className="grid grid-cols-4 items-center gap-4">
                                        <FormLabel className="text-right">Hourly Rate</FormLabel>
                                        <div className="col-span-3">
                                            <FormControl>
                                                <Input type="number" min="0" step="0.01" placeholder="0.00" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </div>
                                    </FormItem>
                                )}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={createUser.isPending}>
                                {createUser.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {createUser.isPending ? 'Creating...' : 'Create User'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
