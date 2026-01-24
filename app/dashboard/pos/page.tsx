import { Metadata } from 'next'
import { POSInterface } from '@/components/pos/pos-interface'
import { RequirePermission } from '@/components/auth/require-permission'

export const metadata: Metadata = {
  title: 'Point of Sale | Inventory ERP',
  description: 'Process sales transactions',
}

export default function POSPage() {
  return (
    <RequirePermission permission="sales.create">
      <div className="h-[calc(100vh-4rem)]">
        <POSInterface />
      </div>
    </RequirePermission>
  )
}
