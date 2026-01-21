export interface ApiMeta {
  page?: number
  limit?: number
  total?: number
  pages?: number
  filters?: Record<string, any>
}

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: {
    code?: string
    message?: string
    details?: any
  }
  meta?: ApiMeta
  aggregations?: Record<string, any>
}
