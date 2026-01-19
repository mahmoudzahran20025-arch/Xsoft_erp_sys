import { getProductById } from '@/lib/actions/products'
import { getCategories } from '@/lib/actions/categories'
import { ProductForm } from '@/components/products/product-form'
import { notFound } from 'next/navigation'

interface EditProductPageProps {
  params: {
    id: string
  }
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const [product, categories] = await Promise.all([
    getProductById(params.id),
    getCategories(),
  ])

  if (!product) {
    notFound()
  }

  return (
    <div className="container mx-auto py-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Edit Product</h1>
        <p className="text-muted-foreground">
          Update product information for {product.name}
        </p>
      </div>

      <div className="rounded-lg border bg-card p-6">
        <ProductForm mode="edit" product={product} categories={categories} />
      </div>
    </div>
  )
}
