/**
 * D1 access is disabled in the Next.js frontend.
 * Use Worker HTTP APIs instead of direct database access.
 */
export type DbInstance = never

export function getDbInstance(): never {
  throw new Error('Direct database access is disabled in the frontend. Use Worker APIs.')
}

export const db = new Proxy({} as never, {
  get() {
    throw new Error('Direct database access is disabled in the frontend. Use Worker APIs.')
  },
})

export function getDbFromRequest(): never {
  throw new Error('Direct database access is disabled in the frontend. Use Worker APIs.')
}
