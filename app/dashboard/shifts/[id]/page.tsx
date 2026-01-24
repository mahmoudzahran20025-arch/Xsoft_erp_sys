import { Metadata } from 'next'
import { ShiftReport } from '@/components/shifts/shift-report'
import { RequirePermission } from '@/components/auth/require-permission'

export const metadata: Metadata = {
  title: 'Shift Report | Inventory ERP',
  description: 'View detailed shift report',
}

interface ShiftReportPageProps {
  params: {
    id: string
  }
}

export default function ShiftReportPage({ params }: ShiftReportPageProps) {
  return (
    <RequirePermission permission="shifts.read">
      <ShiftReport shiftId={params.id} />
    </RequirePermission>
  )
}
