import { BranchForm } from '@/components/branches/branch-form'

export default function NewBranchPage() {
  return (
    <div className="container mx-auto py-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Create New Branch</h1>
        <p className="text-muted-foreground">
          Add a new branch location to the system
        </p>
      </div>

      <div className="rounded-lg border bg-card p-6">
        <BranchForm mode="create" />
      </div>
    </div>
  )
}
