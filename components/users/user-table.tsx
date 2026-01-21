'use client'

import { useEffect, useState } from 'react'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Edit, Trash2, MoreHorizontal, Shield } from 'lucide-react'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { UserRole } from '@/shared/auth'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { EditUserDialog } from './edit-user-dialog'
import { formatSafeDate } from '@/lib/utils'
import { toast } from 'sonner'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface User {
    id: string
    full_name: string
    email: string
    role: UserRole
    branch_id?: string | null
    branch_name: string | null
    active: boolean
    created_at: string
}

export function UserTable() {
    const { api } = useClientApi()
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)

    // Edit dialog state
    const [editDialogOpen, setEditDialogOpen] = useState(false)
    const [editingUser, setEditingUser] = useState<User | null>(null)

    // Deactivate dialog state
    const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false)
    const [deactivatingUser, setDeactivatingUser] = useState<User | null>(null)

    const fetchUsers = async () => {
        try {
            setLoading(true)
            const response = await api.get('/api/users')
            if (response.success && response.data) {
                setUsers(response.data)
            }
        } catch (error) {
            console.error('Failed to fetch users:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchUsers()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const getRoleBadgeVariant = (role: UserRole) => {
        switch (role) {
            case 'Admin':
                return 'destructive'
            case 'Manager':
                return 'default'
            default:
                return 'secondary'
        }
    }

    const getRoleBadgeClass = (role: UserRole) => {
        if (role === 'Manager') {
            return 'bg-blue-600 hover:bg-blue-700'
        }
        if (role === 'Cashier' as UserRole) {
            return 'bg-green-600 hover:bg-green-700 text-white'
        }
        return ''
    }

    const handleEditUser = (user: User) => {
        setEditingUser(user)
        setEditDialogOpen(true)
    }

    const handleDeactivateClick = (user: User) => {
        setDeactivatingUser(user)
        setDeactivateDialogOpen(true)
    }

    const handleDeactivateUser = async () => {
        if (!deactivatingUser) return

        try {
            const response = await api.put(`/api/users/${deactivatingUser.id}`, {
                active: !deactivatingUser.active
            })

            if (response.success) {
                toast.success(deactivatingUser.active ? 'User deactivated' : 'User activated')
                fetchUsers()
            } else {
                toast.error(response.error?.message || 'Failed to update user')
            }
        } catch (error) {
            console.error(error)
            toast.error('An error occurred')
        } finally {
            setDeactivateDialogOpen(false)
            setDeactivatingUser(null)
        }
    }

    if (loading) {
        return <div className="p-8 text-center bg-muted/20 rounded-md animate-pulse">Loading users...</div>
    }

    return (
        <>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>User</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead>Branch</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Joined</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center">
                                    No users found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            users.map((user) => (
                                <TableRow key={user.id}>
                                    <TableCell className="font-medium">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-8 w-8">
                                                <AvatarFallback>{user.full_name?.charAt(0).toUpperCase()}</AvatarFallback>
                                            </Avatar>
                                            <div className="flex flex-col">
                                                <span>{user.full_name}</span>
                                                <span className="text-xs text-muted-foreground">{user.email}</span>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={getRoleBadgeVariant(user.role)}
                                            className={getRoleBadgeClass(user.role)}
                                        >
                                            {user.role}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        {user.branch_name ? (
                                            <span className="font-medium">{user.branch_name}</span>
                                        ) : (
                                            <span className="text-muted-foreground italic">All Branches</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={user.active ? 'outline' : 'destructive'} className={user.active ? 'border-green-500 text-green-600' : ''}>
                                            {user.active ? 'Active' : 'Inactive'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        {formatSafeDate(user.created_at)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon">
                                                    <MoreHorizontal className="h-4 w-4" />
                                                    <span className="sr-only">Open menu</span>
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                <DropdownMenuItem onClick={() => handleEditUser(user)}>
                                                    <Edit className="mr-2 h-4 w-4" />
                                                    Edit Details
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleEditUser(user)}>
                                                    <Shield className="mr-2 h-4 w-4" />
                                                    Change Role
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    className={user.active ? "text-red-600 focus:text-red-600" : "text-green-600 focus:text-green-600"}
                                                    onClick={() => handleDeactivateClick(user)}
                                                >
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    {user.active ? 'Deactivate User' : 'Activate User'}
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Edit User Dialog */}
            <EditUserDialog
                user={editingUser}
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                onSuccess={fetchUsers}
            />

            {/* Deactivate Confirmation Dialog */}
            <AlertDialog open={deactivateDialogOpen} onOpenChange={setDeactivateDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {deactivatingUser?.active ? 'Deactivate User?' : 'Activate User?'}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {deactivatingUser?.active
                                ? 'This will prevent the user from logging in to the system.'
                                : 'This will allow the user to log in to the system again.'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeactivateUser}>
                            {deactivatingUser?.active ? 'Deactivate' : 'Activate'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
