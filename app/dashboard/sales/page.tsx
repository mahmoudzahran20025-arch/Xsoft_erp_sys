import { Metadata } from 'next'
import { SalesList } from '@/components/sales/sales-list'
import { RequirePermission } from '@/components/auth/require-permission'

export const metadata: Metadata = {
  title: 'Sales | Inventory ERP',
  description: 'View and manage sales transactions',
}

import { PERMISSIONS } from '@/shared/auth/permissions'

export default function SalesPage() {
  return (
    <RequirePermission permission={PERMISSIONS.SALES_READ}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Sales</h1>
          <p className="text-muted-foreground">
            View and manage sales transactions
          </p>
        </div>

        <SalesList />
      </div>
    </RequirePermission>
  )
}
