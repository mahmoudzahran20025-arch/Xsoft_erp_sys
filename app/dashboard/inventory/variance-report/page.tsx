import { Suspense } from 'react'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { VarianceReportView } from '@/components/inventory/variance-report-view'

export const metadata = {
  title: 'Variance Report | Inventory ERP',
  description: 'Analyze inventory variance trends and identify discrepancies',
}

export default async function VarianceReportPage() {
  const { userId } = await auth()

  if (!userId) {
    redirect('/sign-in')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Variance Report & Analytics</h1>
        <p className="text-gray-600 mt-1">
          Track and analyze inventory discrepancies over time
        </p>
      </div>

      <Suspense
        fallback={
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        }
      >
        <VarianceReportView />
      </Suspense>
    </div>
  )
}
