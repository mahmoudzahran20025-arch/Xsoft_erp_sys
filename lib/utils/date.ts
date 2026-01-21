/**
 * Date Utilities
 * 
 * Standardized date handling for D1/SQLite compatibility.
 * D1 does NOT accept JavaScript Date objects - always use ISO strings.
 * 
 * @see PROJECT_MASTER_PLAN.md - Date Handling Rules
 */

import { format, parseISO as dateFnsParseISO, isValid } from 'date-fns';

/**
 * Safely converts any date-like value to an ISO 8601 string.
 * Use this BEFORE saving to D1 database.
 * 
 * @example
 * // In service layer:
 * const task = { created_at: toISOString(new Date()) };
 * 
 * @param date - Date object, ISO string, or null/undefined
 * @returns ISO 8601 string or null
 */
export function toISOString(date: Date | string | null | undefined): string | null {
    if (date === null || date === undefined) {
        return null;
    }

    if (typeof date === 'string') {
        // Already a string, but validate it's a proper date
        const parsed = new Date(date);
        if (isValid(parsed)) {
            return parsed.toISOString();
        }
        return null;
    }

    if (date instanceof Date) {
        if (isValid(date)) {
            return date.toISOString();
        }
        return null;
    }

    return null;
}

/**
 * Gets the current timestamp as an ISO 8601 string.
 * Shorthand for toISOString(new Date()).
 * 
 * @example
 * const now = nowISO(); // "2026-01-21T12:35:54.000Z"
 */
export function nowISO(): string {
    return new Date().toISOString();
}

/**
 * Gets today's date at midnight (start of day) as ISO string.
 * Useful for date-only comparisons.
 */
export function todayISO(): string {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today.toISOString();
}

/**
 * Parses an ISO string back to a Date object.
 * Use this when you need to perform date calculations.
 * 
 * @param isoString - ISO 8601 date string
 * @returns Date object or null if invalid
 */
export function parseISO(isoString: string | null | undefined): Date | null {
    if (!isoString) {
        return null;
    }

    try {
        const date = dateFnsParseISO(isoString);
        if (isValid(date)) {
            return date;
        }
        return null;
    } catch {
        return null;
    }
}

/**
 * Formats an ISO date string for display.
 * 
 * @param isoString - ISO 8601 date string
 * @param formatStr - date-fns format string (default: 'MMM dd, yyyy')
 * @param fallback - Fallback string for invalid dates (default: 'N/A')
 * @returns Formatted date string
 * 
 * @example
 * formatDate('2026-01-21T12:35:54.000Z'); // "Jan 21, 2026"
 * formatDate('2026-01-21T12:35:54.000Z', 'yyyy-MM-dd'); // "2026-01-21"
 */
export function formatDate(
    isoString: string | null | undefined,
    formatStr = 'MMM dd, yyyy',
    fallback = 'N/A'
): string {
    if (!isoString) {
        return fallback;
    }

    try {
        const date = dateFnsParseISO(isoString);
        if (isValid(date)) {
            return format(date, formatStr);
        }
        return fallback;
    } catch {
        return fallback;
    }
}

/**
 * Formats a date with time for display.
 * 
 * @param isoString - ISO 8601 date string
 * @param fallback - Fallback string for invalid dates
 * @returns Formatted datetime string (e.g., "Jan 21, 2026, 12:35 PM")
 */
export function formatDateTime(
    isoString: string | null | undefined,
    fallback = 'N/A'
): string {
    return formatDate(isoString, 'MMM dd, yyyy, h:mm a', fallback);
}

/**
 * Formats a time only for display.
 * 
 * @param isoString - ISO 8601 date string
 * @param fallback - Fallback string for invalid dates
 * @returns Formatted time string (e.g., "12:35 PM")
 */
export function formatTime(
    isoString: string | null | undefined,
    fallback = 'N/A'
): string {
    return formatDate(isoString, 'h:mm a', fallback);
}

/**
 * Calculates the difference in hours between two ISO date strings.
 * 
 * @param startISO - Start date ISO string
 * @param endISO - End date ISO string
 * @returns Difference in hours or null if invalid dates
 */
export function diffInHours(
    startISO: string | null | undefined,
    endISO: string | null | undefined
): number | null {
    const start = parseISO(startISO);
    const end = parseISO(endISO);

    if (!start || !end) {
        return null;
    }

    return (end.getTime() - start.getTime()) / (1000 * 60 * 60);
}
