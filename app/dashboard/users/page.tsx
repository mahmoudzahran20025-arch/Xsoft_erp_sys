'use client'

import { UsersDataTable } from '@/components/users/users-data-table'
import { AddUserDialogV2 } from '@/components/users/add-user-dialog-v2'
import { RequirePermission } from '@/components/auth/require-permission'
import { PERMISSIONS } from '@/shared/auth/permissions'

export default function UsersPage() {
    return (
        <RequirePermission permission={PERMISSIONS.USERS_READ}>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight">Users</h2>
                        <p className="text-muted-foreground">Manage system users and access controls.</p>
                    </div>
                    <RequirePermission permission={PERMISSIONS.USERS_CREATE}>
                        <AddUserDialogV2 />
                    </RequirePermission>
                </div>

                <UsersDataTable />
            </div>
        </RequirePermission>
    )
}
