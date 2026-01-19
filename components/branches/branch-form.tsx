'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { branchSchema } from '@/lib/validation/schemas'
import { createBranch, updateBranch } from '@/lib/actions/branches'
import { type Branch } from '@/db/schema'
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
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

interface BranchFormProps {
  branch?: Branch
  mode: 'create' | 'edit'
}

type BranchFormValues = z.infer<typeof branchSchema>

export function BranchForm({ branch, mode }: BranchFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<BranchFormValues>({
    resolver: zodResolver(branchSchema),
    defaultValues: {
      code: branch?.code || '',
      name: branch?.name || '',
      status: branch?.status || 'active',
    },
  })

  const onSubmit = async (data: BranchFormValues) => {
    setIsSubmitting(true)
    try {
      let result
      if (mode === 'create') {
        result = await createBranch(data)
      } else if (branch) {
        result = await updateBranch(branch.id, data)
      }

      if (result?.success) {
        toast.success(
          mode === 'create'
            ? 'Branch created successfully'
            : 'Branch updated successfully'
        )
        router.push('/dashboard/branches')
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
          name="code"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Branch Code</FormLabel>
              <FormControl>
                <Input
                  placeholder="BR-001"
                  {...field}
                  disabled={mode === 'edit'}
                />
              </FormControl>
              <FormDescription>
                Unique identifier for the branch (uppercase letters, numbers, and
                hyphens only)
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Branch Name</FormLabel>
              <FormControl>
                <Input placeholder="Main Branch" {...field} />
              </FormControl>
              <FormDescription>
                Full name of the branch location
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>
                Active branches are available for operations
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/dashboard/branches')}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === 'create' ? 'Create Branch' : 'Update Branch'}
          </Button>
        </div>
      </form>
    </Form>
  )
}
