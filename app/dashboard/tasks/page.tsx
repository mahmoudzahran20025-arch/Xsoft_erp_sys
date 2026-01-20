import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { api } from '@/lib/api-client'
import { getCurrentUser } from '@/lib/auth'
import { TasksView } from './tasks-view'

export const metadata = {
  title: 'Tasks | Inventory ERP',
  description: 'Manage and track tasks',
}

async function getUser() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/sign-in')
  }

  return user
}

async function getUsersAndBranches() {
  const [usersResponse, branchesResponse] = await Promise.all([
    api.get('/api/users'),
    api.get('/api/branches'),
  ])

  const users = (usersResponse as any).data || (usersResponse as any).users || []
  const branches = (branchesResponse as any).data || (branchesResponse as any).branches || []

  return {
    users: users.map((u: any) => ({ id: u.id, full_name: u.full_name })),
    branches: branches.map((b: any) => ({ id: b.id, name: b.name })),
  }
}

export default async function TasksPage() {
  const user = await getUser()
  const { users: allUsers, branches: allBranches } = await getUsersAndBranches()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
        <p className="text-muted-foreground">
          Manage and track operational tasks
        </p>
      </div>

      <Suspense fallback={<div>Loading...</div>}>
        <TasksView
          user={user}
          initialUsers={allUsers}
          initialBranches={allBranches}
        />
      </Suspense>
    </div>
  )
}
