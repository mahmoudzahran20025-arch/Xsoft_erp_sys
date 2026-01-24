"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAttendanceRequests } from "@/lib/hooks/use-attendance-requests"
import { Check, X, Clock, User, Calendar } from "lucide-react"
import { format } from "date-fns"
import { Textarea } from "@/components/ui/textarea"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"

export function ActionCenterWidget() {
    const { requests, isLoading, updateStatus } = useAttendanceRequests()
    const [selectedRequest, setSelectedRequest] = React.useState<any>(null)
    const [action, setAction] = React.useState<'approve' | 'reject' | null>(null)
    const [notes, setNotes] = React.useState("")

    // Filter only pending requests (defensive check)
    const pendingRequests = Array.isArray(requests) ? requests.filter(r => r.status === 'pending') : []

    const handleAction = (request: any, actionType: 'approve' | 'reject') => {
        setSelectedRequest(request)
        setAction(actionType)
        setNotes("")
    }

    const confirmAction = async () => {
        if (!selectedRequest || !action) return

        try {
            await updateStatus.mutateAsync({
                id: selectedRequest.id,
                status: action === 'approve' ? 'approved' : 'rejected',
                notes: notes
            })
            setSelectedRequest(null)
            setAction(null)
        } catch (error) {
            // Error handled by hook
        }
    }

    if (isLoading) {
        return (
            <Card className="col-span-3">
                <CardHeader>
                    <CardTitle>Action Center</CardTitle>
                    <CardDescription>Loading pending tasks...</CardDescription>
                </CardHeader>
            </Card>
        )
    }

    return (
        <Card className="col-span-3 h-full">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>Action Center</CardTitle>
                        <CardDescription>Manage pending approvals and requests</CardDescription>
                    </div>
                    <Badge variant={pendingRequests.length > 0 ? "destructive" : "secondary"}>
                        {pendingRequests.length} Pending
                    </Badge>
                </div>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-[300px] pr-4">
                    {pendingRequests.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                            <Check className="h-12 w-12 mb-4 opacity-20" />
                            <p>All caught up! No pending actions.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {pendingRequests.map((request) => (
                                <div
                                    key={request.id}
                                    className="flex flex-col space-y-3 rounded-lg border p-4 shadow-sm"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center space-x-2">
                                            <Badge variant="outline" className="capitalize">
                                                {request.type.replace('_', ' ')}
                                            </Badge>
                                            <span className="text-sm text-muted-foreground flex items-center">
                                                <Clock className="mr-1 h-3 w-3" />
                                                {format(new Date(request.created_at), 'MMM d, h:mm a')}
                                            </span>
                                        </div>
                                        <div className="flex space-x-2">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                onClick={() => handleAction(request, 'reject')}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                                                onClick={() => handleAction(request, 'approve')}
                                            >
                                                <Check className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex items-center text-sm font-medium">
                                            <User className="mr-2 h-4 w-4 text-primary" />
                                            {request.user_name || 'Unknown User'}
                                        </div>
                                        <div className="flex items-center text-sm text-muted-foreground">
                                            <Calendar className="mr-2 h-4 w-4" />
                                            For: {format(new Date(request.request_date), 'EEEE, MMM d')}
                                        </div>
                                    </div>

                                    <div className="text-sm bg-muted/50 p-2 rounded-md italic">
                                        "{request.reason}"
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>
            </CardContent>

            <Dialog open={!!selectedRequest} onOpenChange={(open) => !open && setSelectedRequest(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {action === 'approve' ? 'Approve Request' : 'Reject Request'}
                        </DialogTitle>
                        <DialogDescription>
                            {action === 'approve'
                                ? 'Are you sure you want to approve this request? The attendance record will be updated automatically.'
                                : 'Please provide a reason for rejection (optional).'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-4">
                        <Textarea
                            placeholder={action === 'approve' ? "Add optional note..." : "Reason for rejection..."}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setSelectedRequest(null)}>
                            Cancel
                        </Button>
                        <Button
                            variant={action === 'approve' ? 'default' : 'destructive'}
                            onClick={confirmAction}
                            disabled={updateStatus.isPending}
                        >
                            {updateStatus.isPending ? 'Processing...' : 'Confirm'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    )
}
