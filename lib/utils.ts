
import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Calculates the "Operational Date" for a given timestamp.
 * 
 * Rule: 
 * - Business Day starts at 09:00 AM.
 * - Business Day ends at 07:00 AM (next day).
 * - Implication: Any time between 00:00 and 06:59 belongs to the PREVIOUS calendar day.
 */
export function getOperationalDate(date: Date): string {
  const operationalDate = new Date(date);
  const hour = operationalDate.getHours();
  if (hour < 7) {
    operationalDate.setDate(operationalDate.getDate() - 1);
  }
  return operationalDate.toISOString().split('T')[0];
}

/**
 * Safely formats a date string or object
 */
export function formatSafeDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  try {
    const d = new Date(date);
    // Check if valid date
    if (isNaN(d.getTime())) return '-';
    // Format as "Jan 23, 2026"
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(d);
  } catch (e) {
    return '-';
  }
}
