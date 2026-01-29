/**
 * Type Guards & Runtime Validators
 * 
 * Defensive utilities to validate data shapes at runtime.
 * Critical for API boundaries where TypeScript types are aspirational.
 * 
 * Rule: The producer (API) adapts to reality. The consumer must never crash.
 */

/**
 * Safely parse ISO date string to Date object
 * Returns null for invalid dates instead of crashing
 */
export function safeParseDate(value: unknown): Date | null {
    if (value === null || value === undefined) return null
    if (value instanceof Date) return isNaN(value.getTime()) ? null : value

    // Handle string or number (timestamp)
    let parsed: Date
    if (typeof value === 'number') {
        parsed = new Date(value)
    } else if (typeof value === 'string') {
        parsed = new Date(value)
    } else {
        return null
    }

    return isNaN(parsed.getTime()) ? null : parsed
}

/**
 * Safely parse number from unknown value
 * Returns 0 for invalid numbers instead of NaN
 */
export function safeParseNumber(value: unknown, defaultValue = 0): number {
    if (typeof value === 'number') return isNaN(value) ? defaultValue : value
    if (typeof value === 'string') {
        const parsed = Number(value)
        return isNaN(parsed) ? defaultValue : parsed
    }
    return defaultValue
}

/**
 * Validate ISO 8601 date string format
 */
export function isValidISOString(value: unknown): value is string {
    if (typeof value !== 'string') return false
    const date = new Date(value)
    return !isNaN(date.getTime()) && value === date.toISOString()
}

/**
 * Type guard: Check if value is non-empty string
 */
export function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.length > 0
}

/**
 * Type guard: Check if value is non-empty array
 */
export function isNonEmptyArray<T>(value: unknown): value is T[] {
    return Array.isArray(value) && value.length > 0
}

/**
 * Normalize nullable field to explicit null or value
 * Prevents undefined from leaking into code expecting null
 */
export function normalizeNullable<T>(value: T | null | undefined): T | null {
    return value === undefined ? null : value
}

/**
 * Safe array access - returns undefined instead of crashing
 */
export function safeArrayAccess<T>(arr: T[] | null | undefined, index: number): T | undefined {
    if (!Array.isArray(arr)) return undefined
    return arr[index]
}

/**
 * Ensure value is defined, throw descriptive error if not
 * Use this at layer boundaries (API responses, critical data)
 */
export function assertDefined<T>(
    value: T | null | undefined,
    fieldName: string
): asserts value is T {
    if (value === null || value === undefined) {
        throw new Error(`Required field '${fieldName}' is null or undefined`)
    }
}

/**
 * Normalize API date field: string | Date | null → Date | null
 * This is the adapter layer between backend reality and frontend expectations
 */
export function normalizeDateField(value: unknown): Date | null {
    return safeParseDate(value)
}

/**
 * Normalize API number field: ensures valid number or default
 */
export function normalizeNumberField(value: unknown, defaultValue = 0): number {
    return safeParseNumber(value, defaultValue)
}
