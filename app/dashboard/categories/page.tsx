import { Suspense } from 'react'
import { getCategoryTree } from '@/lib/actions/categories'
import { CategoryTree } from '@/components/categories/category-tree'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'

export default async function CategoriesPage() {
  const categoryTree = await getCategoryTree()

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Category Management</h1>
          <p className="text-muted-foreground">
            Manage product categories and hierarchies
          </p>
        </div>
        <Link href="/dashboard/categories/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Category
          </Button>
        </Link>
      </div>

      <Suspense fallback={<div>Loading categories...</div>}>
        <CategoryTree categories={categoryTree} />
      </Suspense>
    </div>
  )
}
