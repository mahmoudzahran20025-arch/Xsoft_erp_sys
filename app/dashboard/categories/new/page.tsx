import { CategoryForm } from '@/components/categories/category-form'
import { getCategories } from '@/lib/actions/categories'

export default async function NewCategoryPage() {
  const result = await getCategories()
  // Ensure categories is always an array
  const categories = Array.isArray(result) ? result : (result?.data ?? [])

  return (
    <div className="container mx-auto py-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Create New Category</h1>
        <p className="text-muted-foreground">
          Add a new product category
        </p>
      </div>

      <div className="rounded-lg border bg-card p-6">
        <CategoryForm mode="create" categories={categories} />
      </div>
    </div>
  )
}
