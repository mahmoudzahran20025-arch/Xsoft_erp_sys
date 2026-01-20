import { Suspense } from 'react'
import { api } from '@/lib/api-client'
import { ProductList } from '@/components/products/product-list'
import { Button } from '@/components/ui/button'
import { Plus, Upload } from 'lucide-react'
import Link from 'next/link'

export default async function ProductsPage() {
  // Fetch products and categories from Worker API instead of Server Actions
  const [productsResponse, categoriesResponse] = await Promise.all([
    api.get('/api/products'),
    api.get('/api/categories')
  ])
  const products = productsResponse.data || productsResponse.products || []
  const categories = categoriesResponse.data || categoriesResponse.categories || []

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Product Management</h1>
          <p className="text-muted-foreground">
            Manage product catalog and inventory items
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Link href="/dashboard/products/import" className="w-full sm:w-auto">
            <Button variant="outline" className="w-full sm:w-auto">
              <Upload className="mr-2 h-4 w-4" />
              Import CSV
            </Button>
          </Link>
          <Link href="/dashboard/products/new" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Button>
          </Link>
        </div>
      </div>

      <Suspense fallback={<div>Loading products...</div>}>
        <ProductList products={products} categories={categories} />
      </Suspense>
    </div>
  )
}
