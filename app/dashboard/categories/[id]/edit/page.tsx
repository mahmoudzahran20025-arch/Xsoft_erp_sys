import { getCategoryById, getCategories } from '@/lib/actions/categories'
import { CategoryForm } from '@/components/categories/category-form'
import { notFound } from 'next/navigation'

interface EditCategoryPageProps {
  params: {
    id: string
  }
}

export default async function EditCategoryPage({ params }: EditCategoryPageProps) {
  const [category, categories] = await Promise.all([
    getCategoryById(params.id),
    getCategories(),
  ])

  if (!category) {
    notFound()
  }

  return (
    <div className="container mx-auto py-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Edit Category</h1>
        <p className="text-muted-foreground">
          Update category information for {category.name}
        </p>
      </div>

      <div className="rounded-lg border bg-card p-6">
        <CategoryForm mode="edit" category={category} categories={categories} />
      </div>
    </div>
  )
}
