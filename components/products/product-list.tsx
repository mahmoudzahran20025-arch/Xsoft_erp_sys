'use client'

import { useState } from 'react'
import { type Product, type Category } from '@/db/schema'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Edit, Trash2, Search, Filter, X } from 'lucide-react'
import { useProducts, useDeleteProduct } from '@/lib/hooks/use-products'
import { useCategories } from '@/lib/hooks/use-categories'
import { useRouter } from 'next/navigation'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { MobileCard, MobileCardGrid } from '@/components/ui/mobile-card-grid'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { useDebounce } from '@/lib/hooks/use-debounce'

const ALL_CATEGORIES = '__all_categories__'
const ALL_STATUS = '__all_status__'

function TableSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
        <Skeleton className="h-10 flex-1" />
        <Skeleton className="h-10 w-[200px]" />
        <Skeleton className="h-10 w-[150px]" />
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {['Code', 'Name', 'Category', 'Cost', 'Price', 'Status', 'Actions'].map((h, i) => (
                <TableHead key={i}><Skeleton className="h-4 w-16" /></TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {[...Array(5)].map((_, i) => (
              <TableRow key={i}>
                <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                <TableCell><Skeleton className="h-8 w-8 rounded" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}



export function ProductList() {
  const router = useRouter()
  const [deleteId, setDeleteId] = useState<string | null>(null)

  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const debouncedSearch = useDebounce(searchTerm, 500)
  const [categoryFilter, setCategoryFilter] = useState<string>(ALL_CATEGORIES)
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUS)

  // Hooks
  const { data: products = [], isLoading: isProductsLoading, error } = useProducts({
    search: debouncedSearch,
    category_id: categoryFilter !== ALL_CATEGORIES ? categoryFilter : undefined,
    status: statusFilter !== ALL_STATUS ? (statusFilter as 'active' | 'inactive') : undefined,
  })
  const { data: categories = [] } = useCategories()
  const deleteProduct = useDeleteProduct()

  const hasFilters = !!(searchTerm || categoryFilter !== ALL_CATEGORIES || statusFilter !== ALL_STATUS)

  const clearFilters = () => {
    setSearchTerm('')
    setCategoryFilter(ALL_CATEGORIES)
    setStatusFilter(ALL_STATUS)
  }

  const handleDelete = async () => {
    if (!deleteId) return
    await deleteProduct.mutateAsync(deleteId)
    setDeleteId(null)
  }

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId) return 'Uncategorized'
    const category = categories.find((c) => c.id === categoryId)
    return category?.name || 'Unknown'
  }

  if (isProductsLoading) {
    return <TableSkeleton />
  }

  if (error) {
    return (
      <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-center">
        <p className="text-destructive font-medium">Failed to load products</p>
        <p className="text-sm text-muted-foreground">{(error as Error).message}</p>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search products by name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CATEGORIES}>All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[150px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_STATUS}>All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button variant="ghost" size="icon" onClick={clearFilters} title="Clear Filters">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Mobile Card View */}
        <div className="lg:hidden">
          {products.length === 0 ? (
            <EmptyState
              title="No products found"
              description={hasFilters ? "No products match your current filters." : "Get started by creating your first product."}
              icon={Filter}
              action={hasFilters ? { label: "Clear Filters", onClick: clearFilters, icon: X } : undefined}
            />
          ) : (
            <MobileCardGrid>
              {products.map((product) => (
                <MobileCard
                  key={product.id}
                  title={product.name}
                  subtitle={product.code}
                  fields={[
                    {
                      label: 'Category',
                      value: getCategoryName(product.category_id),
                    },

                    {
                      label: 'Price',
                      value: `$${product.selling_price.toFixed(2)}`,
                    },
                    {
                      label: 'Status',
                      value: (
                        <Badge variant={product.status === 'active' ? 'default' : 'secondary'}>
                          {product.status === 'active' ? 'Active' : 'Inactive'}
                        </Badge>
                      ),
                    },
                  ]}
                  actions={[
                    {
                      label: 'Edit',
                      icon: Edit,
                      onClick: () => router.push(`/dashboard/products/${product.id}/edit`),
                    },
                    {
                      label: 'Delete',
                      icon: Trash2,
                      onClick: () => setDeleteId(product.id),
                      variant: 'destructive',
                    },
                  ]}
                  onClick={() => router.push(`/dashboard/products/${product.id}/edit`)}
                />
              ))}
            </MobileCardGrid>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden lg:block rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Cost Price</TableHead>
                <TableHead className="text-right">Selling Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9}>
                    <EmptyState
                      title="No products found"
                      description={hasFilters ? "No products match your current filters." : "Get started by creating your first product."}
                      icon={Filter}
                      action={hasFilters ? { label: "Clear Filters", onClick: clearFilters, icon: X } : undefined}
                    />
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.code}</TableCell>
                    <TableCell>{product.name}</TableCell>
                    <TableCell>{getCategoryName(product.category_id)}</TableCell>

                    <TableCell className="text-right">
                      ${product.cost_price.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      ${product.selling_price.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={product.status === 'active' ? 'default' : 'secondary'}
                      >
                        {product.status === 'active' ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            router.push(`/dashboard/products/${product.id}/edit`)
                          }
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteId(product.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Results count */}
        <div className="text-sm text-muted-foreground">
          Showing {products.length} products
        </div>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the product
              if it has no inventory movements.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteProduct.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleteProduct.isPending}>
              {deleteProduct.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
