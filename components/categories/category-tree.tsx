'use client'

import { useState } from 'react'
import { type CategoryNode } from '@/lib/actions/categories'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Edit, Trash2, ChevronRight, ChevronDown, Plus } from 'lucide-react'
import { useDeleteCategory } from '@/lib/hooks/use-categories'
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

interface CategoryTreeProps {
  categories: CategoryNode[]
}

export function CategoryTree({ categories }: CategoryTreeProps) {
  const router = useRouter()
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const { mutate: deleteCategoryMutation, isPending: isDeleting } = useDeleteCategory()

  const handleDelete = () => {
    if (!deleteId) return

    deleteCategoryMutation(deleteId, {
      onSuccess: () => {
        setDeleteId(null)
      },
      // Error handled in hook
    })
  }

  const toggleExpand = (id: string) => {
    const newExpanded = new Set(expandedIds)
    if (newExpanded.has(id)) {
      newExpanded.delete(id)
    } else {
      newExpanded.add(id)
    }
    setExpandedIds(newExpanded)
  }

  const renderCategory = (category: CategoryNode, level: number = 0) => {
    const hasChildren = category.children.length > 0
    const isExpanded = expandedIds.has(category.id)

    return (
      <div key={category.id}>
        <div
          className="flex items-center gap-2 py-2 px-4 hover:bg-muted/50 rounded-md"
          style={{ paddingLeft: `${level * 24 + 16}px` }}
        >
          {hasChildren ? (
            <button
              onClick={() => toggleExpand(category.id)}
              className="p-1 hover:bg-muted rounded"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          ) : (
            <div className="w-6" />
          )}

          <span className="flex-1 font-medium">{category.name}</span>

          <Badge variant={category.active ? 'default' : 'secondary'}>
            {category.active ? 'Active' : 'Inactive'}
          </Badge>

          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                router.push(`/dashboard/categories/${category.id}/edit`)
              }
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDeleteId(category.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div>
            {category.children.map((child) => renderCategory(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="rounded-md border bg-card">
        {categories.length === 0 ? (
          <EmptyState
            title="No categories found"
            description="Create your first category to get started."
            action={{
              label: "Add Category",
              onClick: () => router.push('/dashboard/categories/new'),
              icon: Plus
            }}
          />
        ) : (
          <div className="p-2">
            {categories.map((category) => renderCategory(category))}
          </div>
        )}
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              category if it has no subcategories.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
