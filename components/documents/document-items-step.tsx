'use client'

import * as React from 'react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Trash2 } from 'lucide-react'
import { useClientApi } from '@/lib/hooks/use-client-api'

interface DocumentItemsStepProps {
  data: any
  onChange: (data: any) => void
  errors?: Record<string, string>
}

// Mocking stock for now, in real app this comes from `api/inventory`
const getStock = (productId: string) => {
  // In a real scenario, we'd pass inventory data or fetch it.
  // For visual separation, let's assume we show it.
  return Math.floor(Math.random() * 100)
}

export function DocumentItemsStep({ data, onChange, errors }: DocumentItemsStepProps) {
  const [products, setProducts] = React.useState<Array<{ id: string; name: string; code: string; unit: string; cost_price: number }>>([])
  const { api, isLoaded } = useClientApi()

  React.useEffect(() => {
    if (!isLoaded) return

    // Fetch products with authenticated token
    api.get('/api/products')
      .then((response) => {
        const products = response.data || (response as any).products || []
        setProducts(products)
      })
      .catch((error) => {
        console.error('Error fetching products:', error)
      })
  }, [api, isLoaded])

  // Determine if we are in "Financial Mode" (User inputs COST) or "Logistics Mode" (Cost is read-only/hidden)
  const isFinancial = ['invoice', 'expense'].includes(data.document_type)

  const items = data.items || []

  const addItem = () => {
    const newItems = [
      ...items,
      {
        product_id: '',
        quantity: 0,
        unit_price: 0,
        notes: '',
      },
    ]
    onChange({ items: newItems })
  }

  const removeItem = (index: number) => {
    const newItems = items.filter((_: any, i: number) => i !== index)
    onChange({ items: newItems })
  }

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }

    // Auto-fill unit price when product is selected
    if (field === 'product_id') {
      const product = products.find(p => p.id === value)
      if (product) {
        if (!isFinancial) {
          // Logistics: Use Cost Price as "Unit Price" reference (Read-only usually)
          newItems[index].unit_price = product.cost_price
          // Or selling price? For transfers, usually Cost.
        } else {
          // Invoice: Default to 0 or last cost? Let's leave it 0 for user to input.
          // Actually, showing current cost helps comparison.
          newItems[index].unit_price = product.cost_price || 0
        }
      }
    }

    onChange({ items: newItems })
  }

  const calculateTotal = () => {
    return items.reduce((sum: number, item: any) => {
      return sum + (item.quantity * item.unit_price)
    }, 0)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Label>Document Items</Label>
        <Button type="button" size="sm" onClick={addItem}>
          <Plus className="mr-2 h-4 w-4" />
          Add Item
        </Button>
      </div>

      {errors?.items && (
        <p className="text-sm text-destructive">{errors.items}</p>
      )}

      {items.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed rounded-lg">
          <p className="text-muted-foreground mb-4">No items added yet</p>
          <Button type="button" onClick={addItem}>
            <Plus className="mr-2 h-4 w-4" />
            Add First Item
          </Button>
        </div>
      ) : (
        <div className="border rounded-lg overflow-x-auto max-h-[400px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[300px]">Product</TableHead>

                {/* Logistics Mode: Show Stock Info */}
                {!isFinancial && <TableHead className="w-[100px] text-xs text-muted-foreground">Current Stock</TableHead>}

                <TableHead className="w-[120px]">Quantity</TableHead>

                {/* Financial Mode: Show Price prominently */}
                {isFinancial && <TableHead className="w-[120px]">Unit Cost</TableHead>}
                {isFinancial && <TableHead className="w-[120px]">Tax %</TableHead>}

                {/* Logistics Mode: Show Estimated Cost (muted) */}
                {!isFinancial && <TableHead className="w-[120px] text-xs text-muted-foreground">Est. Unit Val</TableHead>}

                <TableHead className="w-[120px]">Total</TableHead>
                <TableHead className="w-[200px]">Notes</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item: any, index: number) => {
                const total = item.quantity * item.unit_price

                return (
                  <TableRow key={index}>
                    <TableCell>
                      <Select
                        value={item.product_id}
                        onValueChange={(value) => updateItem(index, 'product_id', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map((product) => (
                            <SelectItem key={product.id} value={product.id}>
                              {product.code} - {product.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    {/* Logistics Stock Column */}
                    {!isFinancial && (
                      <TableCell>
                        <span className="text-xs font-mono bg-slate-100 px-2 py-1 rounded-md text-slate-600">
                          {item.product_id ? `${getStock(item.product_id)} units` : '-'}
                        </span>
                      </TableCell>
                    )}

                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.quantity}
                        onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                        placeholder="0"
                        className={isFinancial ? "border-blue-200 focus:border-blue-500" : "border-green-200 focus:border-green-500"}
                      />
                    </TableCell>

                    {/* Financial Unit Price */}
                    {isFinancial && (
                      <TableCell>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) => updateItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                          placeholder="0.00"
                          className="font-mono"
                        />
                      </TableCell>
                    )}
                    {isFinancial && (
                      <TableCell>
                        <span className="text-sm text-muted-foreground">0%</span>
                      </TableCell>
                    )}

                    {/* Logistics Read-Only Cost */}
                    {!isFinancial && (
                      <TableCell>
                        <span className="text-sm text-muted-foreground font-mono">
                          {item.unit_price?.toFixed(2)}
                        </span>
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="font-medium">{total.toFixed(2)}</div>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="text"
                        value={item.notes || ''}
                        onChange={(e) => updateItem(index, 'notes', e.target.value)}
                        placeholder="Optional notes"
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(index)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {items.length > 0 && (
        <div className="flex justify-end">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-8">
              <span className="text-sm font-medium">Total Amount:</span>
              <span className="text-lg font-bold">{calculateTotal().toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
