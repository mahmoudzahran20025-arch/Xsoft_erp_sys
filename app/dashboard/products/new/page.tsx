import { ProductForm } from '@/components/products/product-form'
import { getCategories } from '@/lib/actions/categories'

export default async function NewProductPage() {
  const categories = await getCategories()

  return (
    <div className="container mx-auto py-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Create New Product</h1>
        <p className="text-muted-foreground">
          Add a new product to the catalog
        </p>
      </div>

      <div className="rounded-lg border bg-card p-6">
        <ProductForm mode="create" categories={categories} />
      </div>
    </div>
  )
}
