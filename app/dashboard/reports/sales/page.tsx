import { Metadata } from 'next'
import { SalesReport } from '@/components/reports/sales-report'
import { RequirePermission } from '@/components/auth/require-permission'

export const metadata: Metadata = {
  title: 'Sales Report | Inventory ERP',
  description: 'View sales analytics and reports',
}

export default function SalesReportPage() {
  return (
    <RequirePermission permission="sales.read">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Sales Report</h1>
          <p className="text-muted-foreground">
            View sales analytics, trends, and detailed reports
          </p>
        </div>

        <SalesReport />
      </div>
    </RequirePermission>
  )
}
