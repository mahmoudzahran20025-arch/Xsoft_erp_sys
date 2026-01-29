'use client'

import { RequirePermission } from '@/components/auth/require-permission'
import { PERMISSIONS } from '@/shared/auth/permissions'
import { ShiftsTable } from '@/components/shifts/shifts-table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { StartShiftDialog } from '@/components/shifts/start-shift-dialog'
import { useAuth } from '@/lib/providers/auth-provider'

export default function ShiftsPage() {
  const [startShiftOpen, setStartShiftOpen] = useState(false)
  const { defaultBranch } = useAuth()

  return (
    <RequirePermission permission={PERMISSIONS.SHIFTS_READ}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Shifts</h2>
            <p className="text-muted-foreground">Manage and track employee shifts.</p>
          </div>
          <Button onClick={() => setStartShiftOpen(true)}>
            Start Shift
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Shifts History</CardTitle>
          </CardHeader>
          <CardContent>
            <ShiftsTable />
          </CardContent>
        </Card>

        <StartShiftDialog
          open={startShiftOpen}
          onOpenChange={setStartShiftOpen}
          branchId={defaultBranch || ''} // Uses user's primary branch
        />
      </div >
    </RequirePermission >
  )
}
