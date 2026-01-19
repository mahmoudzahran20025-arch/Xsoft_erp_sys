/**
 * Error Tracking Service
 * Centralized error tracking and reporting for production monitoring
 */

export interface ErrorContext {
  userId?: string
  branchId?: string
  action?: string
  metadata?: Record<string, any>
}

export interface ErrorReport {
  message: string
  stack?: string
  context?: ErrorContext
  timestamp: Date
  severity: 'low' | 'medium' | 'high' | 'critical'
  environment: string
}

class ErrorTracker {
  private isProduction: boolean
  private errors: ErrorReport[] = []

  constructor() {
    this.isProduction = process.env.NODE_ENV === 'production'
  }

  /**
   * Track an error with context
   */
  captureError(
    error: Error,
    context?: ErrorContext,
    severity: ErrorReport['severity'] = 'medium'
  ): void {
    const errorReport: ErrorReport = {
      message: error.message,
      stack: error.stack,
      context,
      timestamp: new Date(),
      severity,
      environment: process.env.NODE_ENV || 'development',
    }

    // Store error locally
    this.errors.push(errorReport)

    // Log to console in development
    if (!this.isProduction) {
      console.error('Error tracked:', errorReport)
    }

    // In production, send to monitoring service
    if (this.isProduction) {
      this.sendToMonitoringService(errorReport)
    }

    // Log critical errors immediately
    if (severity === 'critical') {
      this.logCriticalError(errorReport)
    }
  }

  /**
   * Track a custom message
   */
  captureMessage(
    message: string,
    context?: ErrorContext,
    severity: ErrorReport['severity'] = 'low'
  ): void {
    const errorReport: ErrorReport = {
      message,
      context,
      timestamp: new Date(),
      severity,
      environment: process.env.NODE_ENV || 'development',
    }

    this.errors.push(errorReport)

    if (this.isProduction) {
      this.sendToMonitoringService(errorReport)
    }
  }

  /**
   * Send error to external monitoring service (e.g., Sentry, Cloudflare Analytics)
   */
  private async sendToMonitoringService(error: ErrorReport): Promise<void> {
    try {
      // If Sentry DSN is configured, send to Sentry
      if (process.env.SENTRY_DSN) {
        // In a real implementation, you would use @sentry/nextjs
        // For now, we'll just log that we would send it
        console.log('Would send to Sentry:', error)
      }

      // Send to Cloudflare Analytics
      if (typeof fetch !== 'undefined') {
        await fetch('/api/monitoring/errors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(error),
        }).catch((err) => {
          // Fail silently to avoid infinite error loops
          console.error('Failed to send error to monitoring:', err)
        })
      }
    } catch (err) {
      // Fail silently to avoid infinite error loops
      console.error('Error in sendToMonitoringService:', err)
    }
  }

  /**
   * Log critical errors with immediate notification
   */
  private logCriticalError(error: ErrorReport): void {
    console.error('CRITICAL ERROR:', error)

    // In production, you might want to:
    // - Send email notification
    // - Send Slack/Discord notification
    // - Trigger PagerDuty alert
    // - Log to dedicated critical error log
  }

  /**
   * Get recent errors for debugging
   */
  getRecentErrors(limit: number = 10): ErrorReport[] {
    return this.errors.slice(-limit)
  }

  /**
   * Clear error history
   */
  clearErrors(): void {
    this.errors = []
  }

  /**
   * Get error statistics
   */
  getErrorStats(): {
    total: number
    bySeverity: Record<string, number>
    recent: ErrorReport[]
  } {
    const bySeverity: Record<string, number> = {
      low: 0,
      medium: 0,
      high: 0,
      critical: 0,
    }

    this.errors.forEach((error) => {
      bySeverity[error.severity]++
    })

    return {
      total: this.errors.length,
      bySeverity,
      recent: this.getRecentErrors(5),
    }
  }
}

// Singleton instance
export const errorTracker = new ErrorTracker()

/**
 * Helper function to track errors in try-catch blocks
 */
export function trackError(
  error: unknown,
  context?: ErrorContext,
  severity?: ErrorReport['severity']
): void {
  if (error instanceof Error) {
    errorTracker.captureError(error, context, severity)
  } else {
    errorTracker.captureMessage(
      String(error),
      context,
      severity || 'medium'
    )
  }
}
