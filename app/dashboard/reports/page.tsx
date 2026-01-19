import { Metadata } from 'next'
import { ReportsDashboard } from './reports-dashboard'
import { RequirePermission } from '@/components/auth/require-permission'

export const metadata: Metadata = {
  title: 'Reports & Analytics | Inventory ERP',
  description: 'Comprehensive reports and analytics dashboard',
}

export default function ReportsPage() {
  return (
    <RequirePermission permission="reports:read">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground">
            Comprehensive business intelligence and reporting
          </p>
        </div>

        <ReportsDashboard />
      </div>
    </RequirePermission>
  )
}
