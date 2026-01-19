# Optimistic Updates Guide

This document describes how to implement optimistic updates in the Inventory ERP System, addressing Requirements 17.8 and 17.9.

## Overview

Optimistic updates improve perceived performance by updating the UI immediately before the server confirms the change. If the server request fails, the UI automatically rolls back to the previous state.

## Benefits

- **Instant Feedback**: Users see changes immediately
- **Better UX**: No waiting for server responses
- **Automatic Rollback**: Failed requests revert automatically
- **Reduced Perceived Latency**: App feels faster

## Basic Usage

### 1. Simple Optimistic Update

```typescript
import { useOptimisticMutation } from '@/lib/hooks/use-optimistic-mutation'
import { queryKeys } from '@/lib/cache/query-keys'

function ProductList() {
  const mutation = useOptimisticMutation({
    mutationFn: updateProduct,
    queryKey: queryKeys.products.list(),
    updateFn: (oldData, variables) => {
      // Update the product in the list
      return oldData.map(product =>
        product.id === variables.id
          ? { ...product, ...variables }
          : product
      )
    },
    successMessage: 'Product updated',
    errorMessage: 'Failed to update product',
  })

  const handleUpdate = (id: string, data: Partial<Product>) => {
    mutation.mutate({ id, ...data })
  }

  return (
    // UI code
  )
}
```

### 2. Create with Optimistic Update

```typescript
import { useOptimisticCreate } from '@/lib/hooks/use-optimistic-mutation'

function CreateProduct() {
  const mutation = useOptimisticCreate(
    createProduct,
    queryKeys.products.list(),
    {
      successMessage: 'Product created',
      errorMessage: 'Failed to create product',
    }
  )

  const handleCreate = (data: NewProduct) => {
    mutation.mutate(data)
  }

  return (
    // UI code
  )
}
```

### 3. Update with Optimistic Update

```typescript
import { useOptimisticUpdate } from '@/lib/hooks/use-optimistic-mutation'

function EditProduct({ productId }: { productId: string }) {
  const mutation = useOptimisticUpdate(
    updateProduct,
    queryKeys.products.list(),
    {
      successMessage: 'Product updated',
    }
  )

  const handleUpdate = (data: Partial<Product>) => {
    mutation.mutate({ id: productId, ...data })
  }

  return (
    // UI code
  )
}
```

### 4. Delete with Optimistic Update

```typescript
import { useOptimisticDelete } from '@/lib/hooks/use-optimistic-mutation'

function ProductList() {
  const mutation = useOptimisticDelete(
    deleteProduct,
    queryKeys.products.list(),
    {
      successMessage: 'Product deleted',
    }
  )

  const handleDelete = (id: string) => {
    mutation.mutate(id)
  }

  return (
    // UI code
  )
}
```

### 5. Toggle with Optimistic Update

```typescript
import { useOptimisticToggle } from '@/lib/hooks/use-optimistic-mutation'

function ProductList() {
  const mutation = useOptimisticToggle(
    toggleProductActive,
    queryKeys.products.list(),
    'active',
    {
      successMessage: 'Product status updated',
    }
  )

  const handleToggle = (id: string) => {
    mutation.mutate({ id, field: 'active' })
  }

  return (
    // UI code
  )
}
```

## Loading States

### 1. Skeleton Loading

Use skeleton components while data is loading:

```typescript
import { SkeletonTable, SkeletonCard } from '@/components/ui/skeleton'

function ProductList() {
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.products.list(),
    queryFn: getProducts,
  })

  if (isLoading) {
    return <SkeletonTable rows={10} columns={5} />
  }

  return (
    // Render data
  )
}
```

### 2. Loading Indicators

Show loading indicators for operations:

```typescript
import { LoadingSpinner } from '@/components/ui/loading-indicator'

function SaveButton() {
  const mutation = useMutation({ mutationFn: saveData })

  return (
    <button disabled={mutation.isPending}>
      {mutation.isPending ? (
        <>
          <LoadingSpinner size="sm" />
          Saving...
        </>
      ) : (
        'Save'
      )}
    </button>
  )
}
```

### 3. Global Loading

Use global loading for page-level operations:

```typescript
import { useLoading } from '@/components/ui/loading-indicator'

function MyComponent() {
  const { showLoading, hideLoading } = useLoading()

  const handleLongOperation = async () => {
    showLoading('Processing...')
    try {
      await longOperation()
    } finally {
      hideLoading()
    }
  }

  return (
    // UI code
  )
}
```

### 4. Loading with Threshold

Only show loading indicator if operation takes longer than threshold:

```typescript
import { withLoadingIndicator } from '@/lib/utils/performance'

async function fetchData() {
  return withLoadingIndicator(
    async () => {
      return await getData()
    },
    500 // Show loading after 500ms
  )
}
```

## Skeleton Components

### Available Skeletons

```typescript
import {
  Skeleton,
  SkeletonText,
  SkeletonCard,
  SkeletonTable,
  SkeletonKPI,
  SkeletonForm,
  SkeletonDashboard,
  SkeletonList,
} from '@/components/ui/skeleton'

// Basic skeleton
<Skeleton className="h-4 w-full" />

// Text lines
<SkeletonText lines={3} />

// Card
<SkeletonCard />

// Table
<SkeletonTable rows={5} columns={4} />

// KPI card
<SkeletonKPI />

// Form
<SkeletonForm fields={4} />

// Dashboard
<SkeletonDashboard />

// List
<SkeletonList items={5} />
```

### Custom Skeletons

Create custom skeletons for specific layouts:

```typescript
function ProductCardSkeleton() {
  return (
    <div className="rounded-lg border p-4 space-y-3">
      <Skeleton variant="rectangular" className="h-48 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
      <div className="flex gap-2">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
      </div>
    </div>
  )
}
```

## Best Practices

### 1. Always Show Loading State

Never leave users wondering if something is happening:

```typescript
// ❌ Bad: No loading state
function MyComponent() {
  const { data } = useQuery({ queryKey, queryFn })
  return <div>{data?.map(...)}</div>
}

// ✅ Good: Clear loading state
function MyComponent() {
  const { data, isLoading } = useQuery({ queryKey, queryFn })
  
  if (isLoading) {
    return <SkeletonList />
  }
  
  return <div>{data?.map(...)}</div>
}
```

### 2. Use Optimistic Updates for Quick Actions

Use optimistic updates for actions that are likely to succeed:

```typescript
// ✅ Good for: Toggle, like, favorite, simple updates
const mutation = useOptimisticToggle(...)

// ❌ Avoid for: Complex validations, file uploads, payment processing
```

### 3. Provide Feedback on Mutations

Always show feedback when mutations complete:

```typescript
const mutation = useMutation({
  mutationFn: saveData,
  onSuccess: () => {
    toast.success('Saved successfully')
  },
  onError: (error) => {
    toast.error(error.message)
  },
})
```

### 4. Disable Actions During Loading

Prevent duplicate submissions:

```typescript
<button
  onClick={handleSave}
  disabled={mutation.isPending}
>
  {mutation.isPending ? 'Saving...' : 'Save'}
</button>
```

### 5. Show Progress for Long Operations

For operations that take more than a few seconds:

```typescript
import { LoadingBar } from '@/components/ui/loading-indicator'

function FileUpload() {
  const [progress, setProgress] = useState(0)

  return (
    <div>
      <LoadingBar progress={progress} />
      <p>{progress}% uploaded</p>
    </div>
  )
}
```

## Error Handling

### Automatic Rollback

Optimistic updates automatically rollback on error:

```typescript
const mutation = useOptimisticUpdate(
  updateProduct,
  queryKeys.products.list(),
  {
    errorMessage: 'Failed to update product',
  }
)

// If mutation fails, UI automatically reverts to previous state
```

### Custom Error Handling

Add custom error handling:

```typescript
const mutation = useOptimisticMutation({
  mutationFn: updateProduct,
  queryKey: queryKeys.products.list(),
  updateFn: (oldData, variables) => {
    // Optimistic update
  },
  onError: (error, variables, context) => {
    // Custom error handling
    console.error('Update failed:', error)
    
    // Show detailed error message
    if (error.code === 'INSUFFICIENT_STOCK') {
      toast.error('Not enough stock available')
    }
  },
})
```

## Performance Considerations

### 1. Debounce Rapid Updates

For rapid updates (like typing), debounce the mutation:

```typescript
import { debounce } from '@/lib/utils/performance'

const debouncedMutation = debounce((value) => {
  mutation.mutate(value)
}, 300)
```

### 2. Batch Multiple Updates

Batch multiple updates together:

```typescript
import { batchUpdates } from '@/lib/utils/performance'

const handleBulkUpdate = (items) => {
  batchUpdates(
    items.map(item => () => mutation.mutate(item))
  )
}
```

### 3. Cancel Pending Requests

Cancel pending requests when component unmounts:

```typescript
React.useEffect(() => {
  return () => {
    queryClient.cancelQueries({ queryKey })
  }
}, [])
```

## Testing

### Test Optimistic Updates

```typescript
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

test('optimistic update works', async () => {
  const queryClient = new QueryClient()
  
  const { result } = renderHook(
    () => useOptimisticUpdate(updateProduct, ['products']),
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      ),
    }
  )

  // Set initial data
  queryClient.setQueryData(['products'], [{ id: '1', name: 'Product 1' }])

  // Trigger mutation
  result.current.mutate({ id: '1', name: 'Updated Product' })

  // Check optimistic update
  const data = queryClient.getQueryData(['products'])
  expect(data[0].name).toBe('Updated Product')

  // Wait for mutation to complete
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
})
```

## Examples

See these files for complete examples:

- `components/products/product-list.tsx` - Product list with optimistic updates
- `components/tasks/task-list.tsx` - Task list with toggle optimistic updates
- `components/inventory/inventory-grid.tsx` - Inventory grid with loading skeletons
- `app/dashboard/page.tsx` - Dashboard with skeleton loading

## Troubleshooting

### Optimistic Update Not Working

1. Check query key matches exactly
2. Verify updateFn returns correct data structure
3. Ensure mutation function returns a promise
4. Check for TypeScript errors

### Loading State Not Showing

1. Verify isLoading is checked
2. Check skeleton component is imported
3. Ensure loading threshold is appropriate
4. Verify query is actually loading

### Rollback Not Working

1. Check onError is not preventing rollback
2. Verify context is passed correctly
3. Ensure query key is correct
4. Check for console errors
