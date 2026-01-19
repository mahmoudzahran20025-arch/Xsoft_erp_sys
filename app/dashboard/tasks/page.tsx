import { Suspense } from 'react'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { users, branches } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { TasksView } from './tasks-view'

export const metadata = {
  title: 'Tasks | Inventory ERP',
  description: 'Manage and track tasks',
}

async function getUser() {
  const { userId } = await auth()
  if (!userId) {
    redirect('/sign-in')
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerk_id, userId),
  })

  if (!user) {
    redirect('/sign-in')
  }

  return user
}

async function getUsersAndBranches() {
  const [allUsers, allBranches] = await Promise.all([
    db.select().from(users).where(eq(users.active, true)),
    db.select().from(branches).where(eq(branches.status, 'active')),
  ])

  return {
    users: allUsers.map((u) => ({ id: u.id, full_name: u.full_name })),
    branches: allBranches.map((b) => ({ id: b.id, name: b.name })),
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
