/**
 * Client-side API wrapper
 * 
 * This is a client-safe version for use in 'use client' components.
 * Uses Clerk's useAuth hook token on the client side.
 */

import { API_BASE_URL, IS_DEV } from '@/lib/config/api'
import type { ApiResponse } from '@/lib/types/api'

const WORKER_API_URL = API_BASE_URL

async function parseJsonSafe(response: Response) {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export async function clientApiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null
): Promise<ApiResponse<T>> {
  const url = `${WORKER_API_URL}${endpoint}`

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

  if (IS_DEV) {
    console.info(`[Client API] ${options.method || 'GET'} ${endpoint}`, {
      status: response.status,
      ok: response.ok,
    })
  }

  if (!response.ok) {
    return {
      success: false,
      data: null as T,
      error: {
        code: body?.error?.code || 'API_ERROR',
        message: body?.error?.message || `HTTP ${response.status}`,
      },
    }
  }

  return body as ApiResponse<T>
}

/**
 * Client API helper - for use in client components
 * Token should be obtained via useAuth().getToken()
 */
export const clientApi = {
  get: <T = any>(endpoint: string, token?: string | null) =>
    clientApiRequest<T>(endpoint, { method: 'GET' }, token),

  post: <T = any>(endpoint: string, data: any, token?: string | null) =>
    clientApiRequest<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    }, token),

  put: <T = any>(endpoint: string, data: any, token?: string | null) =>
    clientApiRequest<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    }, token),

  patch: <T = any>(endpoint: string, data: any, token?: string | null) =>
    clientApiRequest<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }, token),

  delete: <T = any>(endpoint: string, token?: string | null) =>
    clientApiRequest<T>(endpoint, { method: 'DELETE' }, token),
}
