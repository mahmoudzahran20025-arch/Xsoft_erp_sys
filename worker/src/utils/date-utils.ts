export function getOperationalDate(date: Date = new Date()): string {
    // Clone date to avoid mutation
    const operationalDate = new Date(date);

    // If time is before 5:00 AM UTC (7:00 AM Local +2), subtract 1 day
    const hour = operationalDate.getHours();
    if (hour < 5) {
        operationalDate.setDate(operationalDate.getDate() - 1);
    }

    // Return YYYY-MM-DD
    return operationalDate.toISOString().split('T')[0];
}

export function getOperationalDateStart(date: Date = new Date()): Date {
    const d = new Date(getOperationalDate(date));
    d.setHours(9, 0, 0, 0); // 9 AM
    return d;
}

export function getOperationalDateEnd(date: Date = new Date()): Date {
    const d = new Date(getOperationalDate(date));
    d.setDate(d.getDate() + 1);
    d.setHours(7, 0, 0, 0); // 7 AM next day
    return d;
}
