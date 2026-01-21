/**
 * Safe Date Formatting Utilities
 * 
 * Wrapper around date-fns that prevents crashes from invalid dates.
 * Never crashes, always returns fallback for invalid input.
 */

import { format as dateFnsFormat, formatDistanceToNow as dateFnsFormatDistanceToNow } from 'date-fns'
import { safeParseDate } from './type-guards'

/**
 * Safely format date with fallback
 * @param value - Date, ISO string, or null/undefined
 * @param formatStr - date-fns format string (default: 'PPP')
 * @param fallback - Text to show for invalid dates (default: 'N/A')
 */
export function safeFormatDate(
    value: unknown,
    formatStr: string = 'PPP',
    fallback: string = 'N/A'
): string {
    const date = safeParseDate(value)
    if (!date) return fallback

    try {
        return dateFnsFormat(date, formatStr)
    } catch {
        return fallback
    }
}

/**
 * Safely format distance to now with fallback
 */
export function safeFormatDistanceToNow(
    value: unknown,
    options?: Parameters<typeof dateFnsFormatDistanceToNow>[1],
    fallback: string = 'N/A'
): string {
    const date = safeParseDate(value)
    if (!date) return fallback

    try {
        return dateFnsFormatDistanceToNow(date, options)
    } catch {
        return fallback
    }
}

/**
 * Check if date value is "recent" (within last N hours)
 */
export function isRecentDate(value: unknown, hoursThreshold: number = 24): boolean {
    const date = safeParseDate(value)
    if (!date) return false

    const now = Date.now()
    const diff = now - date.getTime()
    return diff >= 0 && diff < hoursThreshold * 60 * 60 * 1000
}
