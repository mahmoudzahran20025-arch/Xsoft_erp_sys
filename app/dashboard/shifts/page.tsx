'use client'

import { RequirePermission } from '@/components/auth/require-permission'
import { PERMISSIONS } from '@/shared/auth/permissions'
import { ShiftsTable } from '@/components/shifts/shifts-table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function ShiftsPage() {
  return (
    <RequirePermission permission={PERMISSIONS.SHIFTS_READ}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Shifts</h2>
            <p className="text-muted-foreground">Manage and track employee shifts.</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Shifts History</CardTitle>
          </CardHeader>
          <CardContent>
            <ShiftsTable />
          </CardContent>
        </Card>
      </div>
    </RequirePermission>
  )
}
