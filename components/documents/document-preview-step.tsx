'use client'

import * as React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { format } from 'date-fns'
import { ArrowLeftRight, RotateCcw, Trash2 } from 'lucide-react'
import { useClientApi } from '@/lib/hooks/use-client-api'

interface DocumentPreviewStepProps {
  data: any
  onChange: (data: any) => void
  errors?: Record<string, string>
}

export function DocumentPreviewStep({ data }: DocumentPreviewStepProps) {
  const [branches, setBranches] = React.useState<Record<string, any>>({})
  const [products, setProducts] = React.useState<Record<string, any>>({})
  const { api, isLoaded } = useClientApi()

  React.useEffect(() => {
    if (!isLoaded) return

    // Fetch branches and products for display
    Promise.all([
      api.get('/api/branches'),
      api.get('/api/products'),
    ]).then(([branchesData, productsData]) => {
      const branchMap: Record<string, any> = {}
      const branchList = branchesData.data || (branchesData as any).branches || []
      branchList.forEach((b: any) => {
        branchMap[b.id] = b
      })
      setBranches(branchMap)

      const productMap: Record<string, any> = {}
      const productList = productsData.data || (productsData as any).products || []
      productList.forEach((p: any) => {
        productMap[p.id] = p
      })
      setProducts(productMap)
    }).catch((error) => {
      console.error('Error fetching data:', error)
    })
  }, [api, isLoaded])

  const getDocumentTypeInfo = () => {
    switch (data.document_type) {
      case 'transfer':
        return { label: 'Transfer', icon: ArrowLeftRight, color: 'bg-blue-500' }
      case 'return':
        return { label: 'Return', icon: RotateCcw, color: 'bg-green-500' }
      case 'waste':
        return { label: 'Waste', icon: Trash2, color: 'bg-red-500' }
      case 'factory_order':
        return { label: 'Factory Order', icon: ArrowLeftRight, color: 'bg-purple-500' }
      case 'invoice':
        return { label: 'Vendor Invoice', icon: ArrowLeftRight, color: 'bg-amber-500' }
      case 'receipt':
        return { label: 'Purchase Receipt', icon: ArrowLeftRight, color: 'bg-emerald-500' }
      case 'expense':
        return { label: 'Expense Voucher', icon: ArrowLeftRight, color: 'bg-rose-500' }
      default:
        return { label: 'Unknown', icon: ArrowLeftRight, color: 'bg-gray-500' }
    }
  }

  const typeInfo = getDocumentTypeInfo()
  const Icon = typeInfo.icon

  const calculateTotal = () => {
    return (data.items || []).reduce((sum: number, item: any) => {
      return sum + (item.quantity * item.unit_price)
    }, 0)
  }

  return (
    <div className="space-y-6">
      {/* Document Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${typeInfo.color}`}>
              <Icon className="h-6 w-6 text-white" />
            </div>
            <div>
              <CardTitle>{typeInfo.label} Document</CardTitle>
              <p className="text-sm text-muted-foreground">
                Review the document details before creating
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Document Date</p>
              <p className="text-base">
                {data.document_date ? format(data.document_date, 'PPP') : 'Not set'}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Status</p>
              <Badge variant="secondary">Draft</Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {data.document_type === 'transfer' ? 'Source Branch' : 'Effective Branch'}
              </p>
              <p className="text-base">
                {branches[data.branch_id]?.name || 'Loading...'}
              </p>
            </div>
            {data.document_type === 'transfer' && data.destination_branch_id && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Destination Branch</p>
                <p className="text-base">
                  {branches[data.destination_branch_id]?.name || 'Loading...'}
                </p>
              </div>
            )}
            {data.external_reference && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Reference #</p>
                <p className="text-base">{data.external_reference}</p>
              </div>
            )}
            {data.payment_method && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Payment Method</p>
                <p className="text-base capitalize">{data.payment_method.replace('_', ' ')}</p>
              </div>
            )}
          </div>

          {data.notes && (
            <div>
              <p className="text-sm font-medium text-muted-foreground">Notes</p>
              <p className="text-base whitespace-pre-wrap">{data.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Document Items */}
      <Card>
        <CardHeader>
          <CardTitle>Items ({data.items?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-x-auto max-h-[300px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data.items || []).map((item: any, index: number) => {
                  const product = products[item.product_id]
                  const total = item.quantity * item.unit_price

                  return (
                    <TableRow key={index}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{product?.name || 'Loading...'}</p>
                          <p className="text-sm text-muted-foreground">{product?.code}</p>
                          {item.notes && (
                            <p className="text-sm text-muted-foreground italic mt-1">
                              Note: {item.notes}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {item.quantity} {product?.unit}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.unit_price.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {total.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-end mt-4 pt-4 border-t">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-8">
                <span className="text-base font-medium">Total Amount:</span>
                <span className="text-xl font-bold">{calculateTotal().toFixed(2)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
