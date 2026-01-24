'use client'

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
import { useShifts, useLockShift, Shift } from '@/lib/hooks/use-shifts'
import { formatSafeDate } from '@/lib/utils'
import { Eye, Lock, Clock } from 'lucide-react'

export function ShiftsTable() {
    const { data: shifts, isLoading, error } = useShifts()
    const lockShiftMutation = useLockShift()

    const handleLockShift = (shiftId: string) => {
        lockShiftMutation.mutate(shiftId)
    }

    const getStatusBadge = (status: Shift['status']) => {
        switch (status) {
            case 'open':
                return <Badge className="bg-green-600">Open</Badge>
            case 'closed':
                return <Badge variant="secondary">Closed</Badge>
            case 'locked':
                return <Badge variant="outline" className="border-amber-500 text-amber-600">Locked</Badge>
            default:
                return <Badge variant="secondary">{status}</Badge>
        }
    }

    if (isLoading) {
        return <div className="p-8 text-center bg-muted/20 rounded-md animate-pulse">Loading shifts...</div>
    }

    if (error) {
        return <div className="p-8 text-center text-red-500 bg-red-50 rounded-md">Failed to load shifts</div>
    }

    const shiftsList = shifts || []

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Branch</TableHead>
                        <TableHead>Business Day</TableHead>
                        <TableHead>Start Time</TableHead>
                        <TableHead>End Time</TableHead>
                        <TableHead>Opening Balance</TableHead>
                        <TableHead>Closing Balance</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {shiftsList.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                                No shifts found. Shifts will appear here when employees open them.
                            </TableCell>
                        </TableRow>
                    ) : (
                        shiftsList.map((shift) => (
                            <TableRow key={shift.id}>
                                <TableCell className="font-medium">{shift.opened_by_name || 'Unknown'}</TableCell>
                                <TableCell>{shift.branch_name || 'Unknown Branch'}</TableCell>
                                <TableCell>
                                    <div className="font-medium text-sm">
                                        {shift.operational_date ? formatSafeDate(shift.operational_date, 'MMM d, yyyy') : '-'}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-1 text-sm">
                                        <Clock className="h-3 w-3 text-muted-foreground" />
                                        {formatSafeDate(shift.open_time, 'h:mm a')}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {shift.close_time ? (
                                        <div className="flex items-center gap-1 text-sm">
                                            <Clock className="h-3 w-3 text-muted-foreground" />
                                            {formatSafeDate(shift.close_time, 'MMM d, h:mm a')}
                                        </div>
                                    ) : (
                                        <span className="text-muted-foreground italic">Ongoing</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {shift.opening_balance !== undefined
                                        ? `EGP ${shift.opening_balance.toLocaleString()}`
                                        : '-'}
                                </TableCell>
                                <TableCell>
                                    {shift.closing_balance !== undefined && shift.closing_balance !== null
                                        ? `EGP ${shift.closing_balance.toLocaleString()}`
                                        : '-'}
                                </TableCell>
                                <TableCell>
                                    {getStatusBadge(shift.status)}
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-1">
                                        <Button variant="ghost" size="sm">
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                        {shift.status === 'closed' && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleLockShift(shift.id)}
                                                disabled={lockShiftMutation.isPending}
                                            >
                                                {lockShiftMutation.isPending ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" /> : <Lock className="h-4 w-4" />}
                                            </Button>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
        </div>
    )
}
