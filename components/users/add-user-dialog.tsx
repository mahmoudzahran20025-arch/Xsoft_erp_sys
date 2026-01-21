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
    DialogTrigger,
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
import { Plus } from 'lucide-react'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { UserRole } from '@/shared/auth'

export function AddUserDialog({ onUserAdded }: { onUserAdded?: () => void }) {
    const { api } = useClientApi()
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [branches, setBranches] = useState<{ id: string; name: string }[]>([])
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        role: 'Staff' as UserRole,
        branch_id: '',
    })

    // Fetch branches for partial hydration of select
    useEffect(() => {
        if (open) {
            // In a real app, use a proper branches endpoint or cached data
            // Using /api/branches if available, otherwise we might list users to get distinctive branches?
            // Assuming /api/branches exists since it's in navigation.
            api.get('/api/branches').then((res) => {
                if (res.success && res.data) {
                    setBranches(res.data)
                }
            })
        }
    }, [open, api])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        try {
            const response = await api.post('/api/users', formData)
            if (response.success) {
                setOpen(false)
                setFormData({
                    full_name: '',
                    email: '',
                    role: 'Staff',
                    branch_id: '',
                })
                if (onUserAdded) {
                    onUserAdded()
                }
            } else {
                alert(response.error?.message || 'Failed to create user')
            }
        } catch (error) {
            console.error(error)
            alert('An error occurred')
        } finally {
            setLoading(false)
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
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Add New User</DialogTitle>
                        <DialogDescription>
                            Create a new user account. They will be active immediately.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">
                                Name
                            </Label>
                            <Input
                                id="name"
                                value={formData.full_name}
                                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                className="col-span-3"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="email" className="text-right">
                                Email
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                className="col-span-3"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="role" className="text-right">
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
                                    <SelectItem value="Staff">Staff</SelectItem>
                                    <SelectItem value="OperationsManager">Operations Manager</SelectItem>
                                    <SelectItem value="FinanceManager">Finance Manager</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="branch" className="text-right">
                                Branch
                            </Label>
                            <Select
                                value={formData.branch_id}
                                onValueChange={(val) => setFormData({ ...formData, branch_id: val })}
                            >
                                <SelectTrigger className="col-span-3">
                                    <SelectValue placeholder="Select branch" />
                                </SelectTrigger>
                                <SelectContent>
                                    {branches.map(branch => (
                                        <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Creating...' : 'Create User'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
