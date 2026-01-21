/**
 * Client-side API Client for Worker API
 * 
 * This utility provides a consistent way to make requests to the Worker API
 * from client components, handling authentication, errors, and base URL.
 */

import type { ApiResponse } from '@/lib/types/api'

import { API_BASE_URL, IS_DEV } from '@/lib/config/api'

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

async function getAuthToken(): Promise<string | null> {
  try {
    // For client-side, we'll use Clerk hooks in components
    // This is a fallback for cases where hooks aren't available
    return null
  } catch {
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

  const style = message.startsWith('GET') ? 'color: #0ea5e9' : 'color: #22c55e'
  // eslint-disable-next-line no-console
  console.groupCollapsed(`%c[API] ${message}`, style)
  console.log('Status:', data.status)
  console.log('Body:', data.body)
  console.groupEnd()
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
}

// Convenience methods
export const clientApi = {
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
