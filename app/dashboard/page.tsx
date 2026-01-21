import { requireAuth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardView } from './dashboard-view'

export default async function DashboardPage() {
  const userId = await requireAuth()

  if (!userId) {
    redirect('/sign-in')
  }

  return <DashboardView />
}
