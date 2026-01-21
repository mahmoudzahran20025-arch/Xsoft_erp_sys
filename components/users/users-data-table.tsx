'use client'

/**
 * Users Data Table
 * 
 * Refactored to use TanStack Query for data fetching with proper
 * caching, search, filtering, and optimistic updates.
 */

import { useState, useMemo } from 'react'
import {
    ColumnDef,
    flexRender,
    getCoreRowModel,
    useReactTable,
    getSortedRowModel,
    SortingState,
    getFilteredRowModel,
    getPaginationRowModel,
} from '@tanstack/react-table'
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
import { Input } from '@/components/ui/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { Edit, MoreHorizontal, Shield, Power, Search, Filter, X } from 'lucide-react'
import { useUsers, useToggleUserStatus, type User } from '@/lib/hooks/use-users'
import { useBranches } from '@/lib/hooks/use-branches'
import { EditUserDialog } from './edit-user-dialog'
import { formatSafeDate } from '@/lib/utils'
import type { UserRole } from '@/shared/auth'

// Constants for filter "All" values (Radix requires non-empty strings)
const ALL_ROLES = '__all_roles__'
const ALL_BRANCHES = '__all_branches__'
const ALL_STATUS = '__all_status__'

// ============================================================================
// ROLE STYLING
// ============================================================================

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
    if (role === 'Cashier') {
        return 'bg-green-600 hover:bg-green-700 text-white'
    }
    return ''
}

// ============================================================================
// TABLE SKELETON
// ============================================================================

function TableSkeleton() {
    return (
        <div className="space-y-4">
            <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-[300px]" />
                <Skeleton className="h-10 w-[150px]" />
                <Skeleton className="h-10 w-[150px]" />
            </div>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            {['User', 'Role', 'Branch', 'Status', 'Joined', 'Actions'].map((h) => (
                                <TableHead key={h}><Skeleton className="h-4 w-16" /></TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {[...Array(5)].map((_, i) => (
                            <TableRow key={i}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <Skeleton className="h-8 w-8 rounded-full" />
                                        <div className="space-y-1">
                                            <Skeleton className="h-4 w-24" />
                                            <Skeleton className="h-3 w-32" />
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                                <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-14" /></TableCell>
                                <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                <TableCell><Skeleton className="h-8 w-8 rounded" /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}

// ============================================================================
// EMPTY STATE
// ============================================================================

function EmptyState({ hasFilters, onClearFilters }: { hasFilters: boolean; onClearFilters: () => void }) {
    return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-full bg-muted p-4 mb-4">
                <Filter className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No users found</h3>
            <p className="text-muted-foreground mb-4">
                {hasFilters
                    ? "No users match your current filters."
                    : "Get started by adding your first user."}
            </p>
            {hasFilters && (
                <Button variant="outline" onClick={onClearFilters}>
                    <X className="mr-2 h-4 w-4" />
                    Clear Filters
                </Button>
            )}
        </div>
    )
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function UsersDataTable() {
    // Filters state
    const [search, setSearch] = useState('')
    const [roleFilter, setRoleFilter] = useState<string>(ALL_ROLES)
    const [branchFilter, setBranchFilter] = useState<string>(ALL_BRANCHES)
    const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUS)

    // Dialog state
    const [editDialogOpen, setEditDialogOpen] = useState(false)
    const [editingUser, setEditingUser] = useState<User | null>(null)
    const [toggleDialogOpen, setToggleDialogOpen] = useState(false)
    const [togglingUser, setTogglingUser] = useState<User | null>(null)

    // Table state
    const [sorting, setSorting] = useState<SortingState>([])

    // TanStack Query hooks
    const { data: users = [], isLoading, error } = useUsers({
        search,
        role: roleFilter === ALL_ROLES ? undefined : roleFilter as UserRole,
        branch_id: branchFilter === ALL_BRANCHES ? undefined : branchFilter,
        active: statusFilter === ALL_STATUS ? undefined : statusFilter === 'active',
    })
    const { data: branches = [] } = useBranches()
    const toggleStatus = useToggleUserStatus()

    // Check if any filters are active
    const hasFilters = !!(search || roleFilter !== ALL_ROLES || branchFilter !== ALL_BRANCHES || statusFilter !== ALL_STATUS)

    const clearFilters = () => {
        setSearch('')
        setRoleFilter(ALL_ROLES)
        setBranchFilter(ALL_BRANCHES)
        setStatusFilter(ALL_STATUS)
    }

    // Column definitions
    const columns: ColumnDef<User>[] = useMemo(() => [
        {
            accessorKey: 'full_name',
            header: 'User',
            cell: ({ row }) => {
                const user = row.original
                return (
                    <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                            <AvatarFallback>{user.full_name?.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                            <span className="font-medium">{user.full_name}</span>
                            <span className="text-xs text-muted-foreground">{user.email}</span>
                        </div>
                    </div>
                )
            },
        },
        {
            accessorKey: 'role',
            header: 'Role',
            cell: ({ row }) => (
                <Badge
                    variant={getRoleBadgeVariant(row.original.role)}
                    className={getRoleBadgeClass(row.original.role)}
                >
                    {row.original.role}
                </Badge>
            ),
        },
        {
            accessorKey: 'branch_name',
            header: 'Branch',
            cell: ({ row }) => (
                row.original.branch_name ? (
                    <span className="font-medium">{row.original.branch_name}</span>
                ) : (
                    <span className="text-muted-foreground italic">All Branches</span>
                )
            ),
        },
        {
            accessorKey: 'active',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    variant={row.original.active ? 'outline' : 'destructive'}
                    className={row.original.active ? 'border-green-500 text-green-600' : ''}
                >
                    {row.original.active ? 'Active' : 'Inactive'}
                </Badge>
            ),
        },
        {
            accessorKey: 'created_at',
            header: 'Joined',
            cell: ({ row }) => formatSafeDate(row.original.created_at),
        },
        {
            id: 'actions',
            header: () => <span className="sr-only">Actions</span>,
            cell: ({ row }) => {
                const user = row.original
                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Open menu</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => {
                                setEditingUser(user)
                                setEditDialogOpen(true)
                            }}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => {
                                setEditingUser(user)
                                setEditDialogOpen(true)
                            }}>
                                <Shield className="mr-2 h-4 w-4" />
                                Change Role
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                className={user.active ? 'text-red-600 focus:text-red-600' : 'text-green-600 focus:text-green-600'}
                                onClick={() => {
                                    setTogglingUser(user)
                                    setToggleDialogOpen(true)
                                }}
                            >
                                <Power className="mr-2 h-4 w-4" />
                                {user.active ? 'Deactivate User' : 'Activate User'}
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            },
        },
    ], [])

    const table = useReactTable({
        data: users,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        onSortingChange: setSorting,
        state: { sorting },
        initialState: { pagination: { pageSize: 20 } },
    })

    // Handle toggle confirmation
    const handleToggleStatus = async () => {
        if (!togglingUser) return
        await toggleStatus.mutateAsync({
            id: togglingUser.id,
            active: !togglingUser.active,
        })
        setToggleDialogOpen(false)
        setTogglingUser(null)
    }

    // Loading state
    if (isLoading) {
        return <TableSkeleton />
    }

    // Error state
    if (error) {
        return (
            <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-center">
                <p className="text-destructive font-medium">Failed to load users</p>
                <p className="text-sm text-muted-foreground">{(error as Error).message}</p>
            </div>
        )
    }

    return (
        <>
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search by name or email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9"
                    />
                </div>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="All Roles" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL_ROLES}>All Roles</SelectItem>
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="Manager">Manager</SelectItem>
                        <SelectItem value="OperationsManager">Operations</SelectItem>
                        <SelectItem value="FinanceManager">Finance</SelectItem>
                        <SelectItem value="HRManager">HR</SelectItem>
                        <SelectItem value="Cashier">Cashier</SelectItem>
                        <SelectItem value="Staff">Staff</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={branchFilter} onValueChange={setBranchFilter}>
                    <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="All Branches" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL_BRANCHES}>All Branches</SelectItem>
                        {branches.map((branch) => (
                            <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[130px]">
                        <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL_STATUS}>All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                </Select>
                {hasFilters && (
                    <Button variant="ghost" size="icon" onClick={clearFilters}>
                        <X className="h-4 w-4" />
                    </Button>
                )}
            </div>

            {/* Table */}
            {users.length === 0 ? (
                <EmptyState hasFilters={hasFilters} onClearFilters={clearFilters} />
            ) : (
                <>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <TableRow key={headerGroup.id}>
                                        {headerGroup.headers.map((header) => (
                                            <TableHead key={header.id}>
                                                {header.isPlaceholder
                                                    ? null
                                                    : flexRender(header.column.columnDef.header, header.getContext())}
                                            </TableHead>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableHeader>
                            <TableBody>
                                {table.getRowModel().rows.map((row) => (
                                    <TableRow key={row.id}>
                                        {row.getVisibleCells().map((cell) => (
                                            <TableCell key={cell.id}>
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Pagination */}
                    <div className="flex items-center justify-between py-4">
                        <div className="text-sm text-muted-foreground">
                            Showing {table.getState().pagination.pageIndex * 20 + 1} to{' '}
                            {Math.min((table.getState().pagination.pageIndex + 1) * 20, users.length)}{' '}
                            of {users.length} users
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => table.previousPage()}
                                disabled={!table.getCanPreviousPage()}
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => table.nextPage()}
                                disabled={!table.getCanNextPage()}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                </>
            )}

            {/* Edit Dialog */}
            <EditUserDialog
                user={editingUser}
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                onSuccess={() => setEditingUser(null)}
            />

            {/* Toggle Status Dialog */}
            <AlertDialog open={toggleDialogOpen} onOpenChange={setToggleDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {togglingUser?.active ? 'Deactivate User?' : 'Activate User?'}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {togglingUser?.active
                                ? 'This will prevent the user from logging in to the system.'
                                : 'This will allow the user to log in to the system again.'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleToggleStatus}
                            className={togglingUser?.active ? 'bg-destructive' : 'bg-green-600'}
                        >
                            {toggleStatus.isPending ? 'Processing...' : togglingUser?.active ? 'Deactivate' : 'Activate'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
