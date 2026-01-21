/**
 * Currency Utilities
 * 
 * Standardized currency formatting for EGP (Egyptian Pound).
 * 
 * @see PROJECT_MASTER_PLAN.md
 */

/**
 * Formats a number as Egyptian Pounds (EGP).
 * 
 * @param amount - The amount to format
 * @param options - Formatting options
 * @returns Formatted currency string
 * 
 * @example
 * formatCurrency(1500); // "EGP 1,500.00"
 * formatCurrency(1500, { compact: true }); // "EGP 1.5K"
 * formatCurrency(1500, { symbol: '£' }); // "£1,500.00"
 */
export function formatCurrency(
    amount: number | string | null | undefined,
    options: {
        /** Currency symbol to use (default: 'EGP') */
        symbol?: string;
        /** Locale for formatting (default: 'en-EG') */
        locale?: string;
        /** Number of decimal places (default: 2) */
        decimals?: number;
        /** Use compact notation for large numbers (default: false) */
        compact?: boolean;
        /** Show symbol before or after amount (default: 'before') */
        symbolPosition?: 'before' | 'after';
    } = {}
): string {
    const {
        symbol = 'EGP',
        locale = 'en-EG',
        decimals = 2,
        compact = false,
        symbolPosition = 'before',
    } = options;

    // Handle null/undefined
    if (amount === null || amount === undefined) {
        return symbolPosition === 'before' ? `${symbol} 0.00` : `0.00 ${symbol}`;
    }

    // Convert string to number
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

    // Handle NaN
    if (isNaN(numAmount)) {
        return symbolPosition === 'before' ? `${symbol} 0.00` : `0.00 ${symbol}`;
    }

    try {
        let formatted: string;

        if (compact) {
            formatted = new Intl.NumberFormat(locale, {
                notation: 'compact',
                maximumFractionDigits: 1,
            }).format(numAmount);
        } else {
            formatted = new Intl.NumberFormat(locale, {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            }).format(numAmount);
        }

        return symbolPosition === 'before'
            ? `${symbol} ${formatted}`
            : `${formatted} ${symbol}`;
    } catch {
        // Fallback formatting
        const fallback = numAmount.toFixed(decimals);
        return symbolPosition === 'before'
            ? `${symbol} ${fallback}`
            : `${fallback} ${symbol}`;
    }
}

/**
 * Formats a number as a percentage.
 * 
 * @param value - The value to format (0.15 = 15%)
 * @param decimals - Number of decimal places (default: 0)
 * @returns Formatted percentage string
 * 
 * @example
 * formatPercent(0.15); // "15%"
 * formatPercent(0.1567, 2); // "15.67%"
 */
export function formatPercent(
    value: number | null | undefined,
    decimals = 0
): string {
    if (value === null || value === undefined || isNaN(value)) {
        return '0%';
    }

    return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Formats a large number in compact form.
 * 
 * @param value - The number to format
 * @returns Compact string (e.g., "1.5K", "2.3M")
 */
export function formatCompact(value: number | null | undefined): string {
    if (value === null || value === undefined || isNaN(value)) {
        return '0';
    }

    return new Intl.NumberFormat('en', {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(value);
}

/**
 * Parses a currency string back to a number.
 * 
 * @param currencyString - The formatted currency string
 * @returns The numeric value
 * 
 * @example
 * parseCurrency('EGP 1,500.00'); // 1500
 * parseCurrency('$1,234.56'); // 1234.56
 */
export function parseCurrency(currencyString: string): number {
    if (!currencyString) {
        return 0;
    }

    // Remove currency symbols, spaces, and commas
    const cleaned = currencyString
        .replace(/[^0-9.-]/g, '')
        .trim();

    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
}
