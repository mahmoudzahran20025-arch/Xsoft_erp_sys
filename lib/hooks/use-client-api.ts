'use client'

/**
 * Client-side API Hook
 * 
 * Provides API methods with Clerk authentication tokens automatically injected.
 * Use this in client components that need to make authenticated API calls.
 */

import { useAuth } from '@clerk/nextjs'
import { useCallback, useMemo } from 'react'
import type { ApiResponse } from '@/lib/types/api'
import { API_BASE_URL, IS_DEV } from '@/lib/config/api'

class ApiError extends Error {
    constructor(
        message: string,
        public status: number,
        public code?: string
    ) {
        super(message)
        this.name = 'ApiError'
    }
}

async function parseJsonSafe(response: Response) {
    const text = await response.text()
    if (!text) return null
    try {
        return JSON.parse(text)
    } catch {
        return null
    }
}

function logApiEvent(message: string, data: Record<string, unknown>) {
    if (!IS_DEV) return
    // eslint-disable-next-line no-console
    console.groupCollapsed(`%c[Client API] ${message}`, 'color: #0ea5e9')
    console.log('Status:', data.status)
    console.log('Body:', data.body)
    console.groupEnd()
}

/**
 * Hook that provides authenticated API methods
 * 
 * @example
 * const { api, isLoading } = useClientApi()
 * const branches = await api.get('/api/branches')
 */
export function useClientApi() {
    const { getToken, isLoaded } = useAuth()

    const apiRequest = useCallback(async <T = any>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<ApiResponse<T>> => {
        const url = `${API_BASE_URL}${endpoint}`

        // Get the Clerk session token
        const token = await getToken()

        if (IS_DEV) {
            console.log('[Client API] Token available:', !!token)
        }

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            ...(options.headers as Record<string, string>),
        }

        if (token) {
            headers['Authorization'] = `Bearer ${token}`
        }

        const response = await fetch(url, {
            ...options,
            headers,
        })

        const body = await parseJsonSafe(response)

        logApiEvent(`${options.method || 'GET'} ${endpoint}`, {
            status: response.status,
            ok: response.ok,
            body,
        })

        if (!response.ok) {
            throw new ApiError(
                (body as any)?.error?.message || (body as any)?.error || 'API request failed',
                response.status,
                (body as any)?.error?.code || (body as any)?.code
            )
        }

        if (body === null || typeof body !== 'object') {
            throw new ApiError('Invalid JSON response from API', response.status)
        }

        const typedBody = body as ApiResponse<T>
        if (typedBody.success === false) {
            throw new ApiError(
                typedBody.error?.message || 'API request failed',
                response.status,
                typedBody.error?.code
            )
        }

        return typedBody
    }, [getToken])

    const api = useMemo(() => ({
        get: <T = any>(endpoint: string) => apiRequest<T>(endpoint),
        post: <T = any>(endpoint: string, data?: any) =>
            apiRequest<T>(endpoint, {
                method: 'POST',
                body: data ? JSON.stringify(data) : undefined,
            }),
        put: <T = any>(endpoint: string, data?: any) =>
            apiRequest<T>(endpoint, {
                method: 'PUT',
                body: data ? JSON.stringify(data) : undefined,
            }),
        patch: <T = any>(endpoint: string, data?: any) =>
            apiRequest<T>(endpoint, {
                method: 'PATCH',
                body: data ? JSON.stringify(data) : undefined,
            }),
        delete: <T = any>(endpoint: string) =>
            apiRequest<T>(endpoint, { method: 'DELETE' }),
    }), [apiRequest])

    return {
        api,
        isLoaded,
        apiRequest,
    }
}

export { ApiError }
