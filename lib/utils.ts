import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Safely format a date value, handling:
 * - Invalid dates
 * - Timestamps in milliseconds vs seconds (D1 stores as integer seconds since epoch)
 * - Corrupted date strings
 */
export function formatSafeDate(value: unknown, formatStr = 'MMM dd, yyyy', fallback = 'N/A'): string {
  if (value === null || value === undefined || value === '') return fallback

  try {
    let date: Date | null = null

    // If it's a number (D1 integer timestamp)
    if (typeof value === 'number') {
      // D1 stores timestamps as seconds since epoch (like Unix timestamps)
      // If value is less than 10^10, it's in seconds, otherwise it's in milliseconds
      if (value < 10_000_000_000) {
        // It's in seconds, convert to milliseconds
        date = new Date(value * 1000)
      } else {
        // It's already in milliseconds
        date = new Date(value)
      }
    }
    // If it's a string, try parsing
    else if (typeof value === 'string') {
      // Check if it's a numeric string
      const numValue = Number(value)
      if (!isNaN(numValue)) {
        return formatSafeDate(numValue, formatStr, fallback)
      }
      date = new Date(value)
    }
    // If it's a Date object
    else if (value instanceof Date) {
      date = value
    }

    // Validate the date
    if (date && !isNaN(date.getTime())) {
      const year = date.getFullYear()
      if (year > 1970 && year < 3000) {
        return format(date, formatStr)
      }
    }

    return fallback
  } catch {
    return fallback
  }
}

