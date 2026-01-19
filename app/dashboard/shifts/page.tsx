import { Metadata } from 'next'
import { ShiftsList } from '@/components/shifts/shifts-list'
import { RequirePermission } from '@/components/auth/require-permission'

export const metadata: Metadata = {
  title: 'Cash Shifts | Inventory ERP',
  description: 'Manage cash shifts and reconciliation',
}

export default function ShiftsPage() {
  return (
    <RequirePermission permission="shifts:read">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Cash Shifts</h1>
          <p className="text-muted-foreground">
            Manage cash shifts and reconciliation
          </p>
        </div>

        <ShiftsList />
      </div>
    </RequirePermission>
  )
}
