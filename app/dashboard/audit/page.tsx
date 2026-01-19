import { Suspense } from 'react'
import { AuditLogViewer } from '@/components/audit/audit-log-viewer'

/**
 * Audit Log Page
 * Requirements: 12.1-12.9, 25.1-25.10
 * 
 * Displays searchable audit log interface with filtering and export capabilities
 */
export default function AuditLogPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Trail</h1>
        <p className="text-muted-foreground">
          Track all system changes and user activities
        </p>
      </div>

      <Suspense fallback={<div>Loading audit logs...</div>}>
        <AuditLogViewer />
      </Suspense>
    </div>
  )
}
