/**
 * API Client for Worker API
 * 
 * This utility provides a consistent way to make requests to the Worker API
 * from the frontend, handling authentication, errors, and base URL.
 */

import { auth } from '@clerk/nextjs/server'
import type { ApiResponse } from '@/lib/types/api'

import { API_BASE_URL, IS_DEV } from '@/lib/config/api'

import { toast } from 'sonner'
const WORKER_API_URL = API_BASE_URL

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

interface RequestOptions extends RequestInit {
  // Add any custom options here
}

import { shouldSkipAuth } from '@/lib/config'

async function getAuthToken(): Promise<string | null> {
  if (shouldSkipAuth()) {
    return 'dev-token-bypass'
  }
  try {
    const { getToken } = await auth()
    const token = await getToken()
    if (!token) {
      console.warn('[API Client] No token available from Clerk auth')
    }
    return token || null
  } catch (error) {
    console.warn('[API Client] Failed to get auth token:', error)
    return null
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
  console.info(`[Worker API] ${message}`, data)
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const url = `${WORKER_API_URL}${endpoint}`
  const token = await getAuthToken()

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
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        toast.error('Session Expired. Please sign in again.')
        // Hard redirect to clear any client state/hooks causing loops
        window.location.href = '/sign-in'
      }
    }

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
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        toast.error('Session Expired. Please sign in again.')
        window.location.href = '/sign-in'
      }
    }
    throw new ApiError(
      typedBody.error?.message || 'API request failed',
      response.status,
      typedBody.error?.code
    )
  }

  return typedBody
}

// Convenience methods
export const api = {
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
  delete: <T = any>(endpoint: string) =>
    apiRequest<T>(endpoint, { method: 'DELETE' }),
}
