import { getBranchById } from '@/lib/actions/branches'
import { BranchForm } from '@/components/branches/branch-form'
import { notFound } from 'next/navigation'

interface EditBranchPageProps {
  params: {
    id: string
  }
}

export default async function EditBranchPage({ params }: EditBranchPageProps) {
  const branch = await getBranchById(params.id)

  if (!branch) {
    notFound()
  }

  return (
    <div className="container mx-auto py-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Edit Branch</h1>
        <p className="text-muted-foreground">
          Update branch information for {branch.name}
        </p>
      </div>

      <div className="rounded-lg border bg-card p-6">
        <BranchForm mode="edit" branch={branch} />
      </div>
    </div>
  )
}
