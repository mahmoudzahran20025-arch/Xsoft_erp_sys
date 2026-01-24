
import { useClientApi } from './use-client-api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export interface AttendanceRequest {
    id: string;
    user_id: string;
    branch_id: string;
    type: 'late_entry' | 'early_exit' | 'leave' | 'remote_work' | 'other';
    request_date: string;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    manager_notes?: string;
    created_at: string;
    user_name?: string;
}

export interface CreateAttendanceRequestInput {
    branch_id?: string;
    type: AttendanceRequest['type'];
    request_date: string;
    reason: string;
}

export function useAttendanceRequests() {
    const { api } = useClientApi();
    const queryClient = useQueryClient();

    const { data: requests, isLoading } = useQuery({
        queryKey: ['attendance-requests'],
        queryFn: async () => {
            const response = await api.get('/api/attendance-requests');
            if (response.error) {
                const errMsg = typeof response.error === 'string'
                    ? response.error
                    : response.error?.message || 'Unknown error';
                throw new Error(errMsg);
            }
            return response.data as AttendanceRequest[];
        },
        retry: 1, // Prevent infinite retries crashing the browser
        staleTime: 1000 * 60 * 5, // 5 minutes cache
    });

    const createRequest = useMutation({
        mutationFn: async (data: CreateAttendanceRequestInput) => {
            const response = await api.post('/api/attendance-requests', data);
            if (response.error) {
                const errMsg = typeof response.error === 'string'
                    ? response.error
                    : response.error?.message || 'Unknown error';
                throw new Error(errMsg);
            }
            return response.data;
        },
        onSuccess: () => {
            toast.success('Request submitted successfully');
            queryClient.invalidateQueries({ queryKey: ['attendance-requests'] });
        },
        onError: (error: Error) => {
            toast.error(error.message || 'Failed to submit request');
        },
    });

    const updateStatus = useMutation({
        mutationFn: async ({ id, status, notes }: { id: string; status: 'approved' | 'rejected'; notes?: string }) => {
            const response = await api.patch(`/api/attendance-requests/${id}/status`, { status, notes });
            if (response.error) throw new Error(response.error);
            return response.data;
        },
        onSuccess: () => {
            toast.success('Request status updated');
            queryClient.invalidateQueries({ queryKey: ['attendance-requests'] });
        },
        onError: (error: Error) => {
            toast.error(error.message || 'Failed to update request');
        },
    });

    return {
        requests,
        isLoading,
        createRequest,
        updateStatus,
    };
}
