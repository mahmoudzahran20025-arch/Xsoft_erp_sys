/**
 * Client-side API Client for Worker API
 * 
 * This utility provides a consistent way to make requests to the Worker API
 * from client components, handling authentication, errors, and base URL.
 */

const WORKER_API_URL = process.env.NEXT_PUBLIC_WORKER_API_URL || 'http://localhost:8787'
const IS_DEV = process.env.NODE_ENV !== 'production'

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
  // eslint-disable-next-line no-console
  console.info(`[Worker API] ${message}`, data)
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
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

  return body as T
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
