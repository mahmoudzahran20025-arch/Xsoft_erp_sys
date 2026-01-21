'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createCategory, updateCategory } from '@/lib/actions/categories'
import { type Category } from '@/db/schema'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

// Constant for "no parent" value (Radix requires non-empty strings)
const NO_PARENT = '__no_parent__'

const categoryFormSchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  parent_id: z.string().optional(),
  active: z.boolean().default(true),
})

interface CategoryFormProps {
  category?: Category
  categories: Category[]
  mode: 'create' | 'edit'
}

type CategoryFormValues = z.infer<typeof categoryFormSchema>

export function CategoryForm({ category, categories, mode }: CategoryFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Ensure categories is always an array and filter out current category
  const safeCategories = Array.isArray(categories) ? categories : []
  const availableParents = safeCategories.filter((c) => c.id !== category?.id)

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: category?.name || '',
      parent_id: category?.parent_id || NO_PARENT,
      active: category?.active !== undefined ? category.active : true,
    },
  })

  const onSubmit = async (data: CategoryFormValues) => {
    setIsSubmitting(true)
    try {
      let result
      const parentId = data.parent_id === NO_PARENT ? null : (data.parent_id || null)
      if (mode === 'create') {
        result = await createCategory({
          name: data.name,
          parent_id: parentId,
          active: data.active,
        })
      } else if (category) {
        result = await updateCategory(category.id, {
          name: data.name,
          parent_id: parentId,
          active: data.active,
        })
      }

      if (result?.success) {
        toast.success(
          mode === 'create'
            ? 'Category created successfully'
            : 'Category updated successfully'
        )
        router.push('/dashboard/categories')
        router.refresh()
      } else {
        toast.error(result?.error || 'An error occurred')
      }
    } catch (error) {
      toast.error('An unexpected error occurred')
      console.error('Form submission error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category Name</FormLabel>
              <FormControl>
                <Input placeholder="Category Name" {...field} />
              </FormControl>
              <FormDescription>Name of the category</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="parent_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Parent Category (Optional)</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="No parent (root category)" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={NO_PARENT}>No parent (root category)</SelectItem>
                  {availableParents.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>
                Select a parent category to create a subcategory
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="active"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">Active Status</FormLabel>
                <FormDescription>
                  Active categories are available for products
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/dashboard/categories')}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === 'create' ? 'Create Category' : 'Update Category'}
          </Button>
        </div>
      </form>
    </Form>
  )
}
