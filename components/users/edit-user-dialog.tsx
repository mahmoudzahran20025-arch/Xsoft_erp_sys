'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { UserRole } from '@/shared/auth'
import { toast } from 'sonner'

interface User {
    id: string
    full_name: string
    email: string
    role: UserRole
    branch_id?: string | null
    active: boolean
}

interface EditUserDialogProps {
    user: User | null
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess?: () => void
}

export function EditUserDialog({ user, open, onOpenChange, onSuccess }: EditUserDialogProps) {
    const { api } = useClientApi()
    const [loading, setLoading] = useState(false)
    const [branches, setBranches] = useState<{ id: string; name: string }[]>([])
    const [formData, setFormData] = useState({
        full_name: '',
        role: 'Staff' as UserRole,
        branch_id: '',
        active: true,
    })

    // Fetch branches when dialog opens
    useEffect(() => {
        if (open) {
            api.get('/api/branches').then((res) => {
                if (res.success && res.data) {
                    setBranches(res.data)
                }
            })
        }
    }, [open, api])

    // Populate form when user changes
    useEffect(() => {
        if (user) {
            setFormData({
                full_name: user.full_name || '',
                role: user.role || 'Staff',
                branch_id: user.branch_id || '',
                active: user.active ?? true,
            })
        }
    }, [user])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!user) return

        setLoading(true)
        try {
            // Note: Backend PUT /api/users/:id may need to be implemented
            const response = await api.put(`/api/users/${user.id}`, formData)
            if (response.success) {
                toast.success('User updated successfully')
                onOpenChange(false)
                onSuccess?.()
            } else {
                toast.error(response.error?.message || 'Failed to update user')
            }
        } catch (error) {
            console.error(error)
            toast.error('An error occurred')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Edit User</DialogTitle>
                        <DialogDescription>
                            Update user details and role assignments.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="edit-name" className="text-right">
                                Name
                            </Label>
                            <Input
                                id="edit-name"
                                value={formData.full_name}
                                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                className="col-span-3"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="edit-email" className="text-right">
                                Email
                            </Label>
                            <Input
                                id="edit-email"
                                type="email"
                                value={user?.email || ''}
                                className="col-span-3"
                                disabled
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="edit-role" className="text-right">
                                Role
                            </Label>
                            <Select
                                value={formData.role}
                                onValueChange={(val: UserRole) => setFormData({ ...formData, role: val })}
                            >
                                <SelectTrigger className="col-span-3">
                                    <SelectValue placeholder="Select role" />
                                </SelectTrigger>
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
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="edit-branch" className="text-right">
                                Branch
                            </Label>
                            <Select
                                value={formData.branch_id}
                                onValueChange={(val) => setFormData({ ...formData, branch_id: val })}
                            >
                                <SelectTrigger className="col-span-3">
                                    <SelectValue placeholder="Select branch (optional)" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="__none__">No Branch (All Access)</SelectItem>
                                    {branches.map(branch => (
                                        <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="edit-status" className="text-right">
                                Status
                            </Label>
                            <Select
                                value={formData.active ? 'active' : 'inactive'}
                                onValueChange={(val) => setFormData({ ...formData, active: val === 'active' })}
                            >
                                <SelectTrigger className="col-span-3">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="inactive">Inactive</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
