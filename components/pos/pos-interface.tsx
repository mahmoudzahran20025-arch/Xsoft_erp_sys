'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Banknote,
  Printer,
  Search,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { getProducts } from '@/lib/actions/products'
import { createSale } from '@/lib/actions/sales'
import { getActiveShift } from '@/lib/actions/shifts'
import { PaymentDialog } from './payment-dialog'
import { ShiftDialog } from './shift-dialog'
import { useCurrentUser } from '@/lib/hooks/use-auth'

interface CartItem {
  product: Product
  quantity: number
  unit_price: number
  total_price: number
}

// ... existing imports

export function POSInterface() {
  const { user, isLoading: isUserLoading } = useCurrentUser()
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [activeShift, setActiveShift] = useState<CashShift | null>(null)
  const [loading, setLoading] = useState(false)
  const [showPayment, setShowPayment] = useState(false)
  const [showShiftDialog, setShowShiftDialog] = useState(false)

  // Load products and active shift
  useEffect(() => {
    if (user?.branch_id) {
      loadProducts(user.branch_id)
      loadActiveShift(user.branch_id)
    }
  }, [user?.branch_id])

  const loadProducts = async () => {
    // Note: getProducts is currently global, but we pass status filter
    const result = await getProducts({ status: 'active', limit: 100 })
    if (result.success) {
      setProducts(result.data ?? [])
    }
  }

  const loadActiveShift = async (branchId: string) => {
    try {
      const result = await getActiveShift(branchId)
      if (result.success && result.data) {
        setActiveShift(result.data)
      } else {
        // No active shift, show dialog to open one
        setShowShiftDialog(true)
      }
    } catch (error) {
      console.error('Failed to load shift', error)
      toast.error('Failed to check shift status')
    }
  }

  // Filter products based on search
  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.code.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Add product to cart
  const addToCart = (product: Product) => {
    const existingItem = cart.find((item) => item.product.id === product.id)

    if (existingItem) {
      setCart(
        cart.map((item) =>
          item.product.id === product.id
            ? {
              ...item,
              quantity: item.quantity + 1,
              total_price: (item.quantity + 1) * item.unit_price,
            }
            : item
        )
      )
    } else {
      setCart([
        ...cart,
        {
          product,
          quantity: 1,
          unit_price: product.selling_price,
          total_price: product.selling_price,
        },
      ])
    }

    toast.success(`${product.name} added to cart`)
  }

  // Update cart item quantity
  const updateQuantity = (productId: string, delta: number) => {
    setCart(
      cart
        .map((item) => {
          if (item.product.id === productId) {
            const newQuantity = item.quantity + delta
            if (newQuantity <= 0) return null
            return {
              ...item,
              quantity: newQuantity,
              total_price: newQuantity * item.unit_price,
            }
          }
          return item
        })
        .filter((item): item is CartItem => item !== null)
    )
  }

  // Remove item from cart
  const removeFromCart = (productId: string) => {
    setCart(cart.filter((item) => item.product.id !== productId))
  }

  // Clear cart
  const clearCart = () => {
    setCart([])
  }

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + item.total_price, 0)
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  // Handle payment completion
  const handlePaymentComplete = async (paymentData: {
    payment_method: 'cash' | 'card' | 'mixed'
    cash_amount: number
    card_amount: number
    customer_name?: string
  }) => {
    if (!activeShift || !user) {
      toast.error('No active shift found')
      return
    }

    setLoading(true)

    try {
      // Map mixed payment to supported backend timestamp or note
      const backendPaymentMethod = paymentData.payment_method === 'mixed' ? 'cash' : (paymentData.payment_method as any)
      const notes = paymentData.payment_method === 'mixed'
        ? `Split payment: Cash ${paymentData.cash_amount}, Card ${paymentData.card_amount}`
        : undefined

      const result = await createSale({
        branch_id: user.branch_id!,
        // shift_id is not in CreateSaleData types but likely handled by backend or needs update
        // The CreateSaleData interface does not have shift_id, but the database schema does.
        // Assuming backend infers it from active shift or we need to add it if schema supports it.
        // Current CreateSaleData in sales.ts checks: branch_id, customer_name, items, payment_method, notes
        customer_name: paymentData.customer_name,
        payment_method: backendPaymentMethod,
        notes: notes,
        items: cart.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
          unit_price: item.unit_price,
        })),
      })

      if (result.success) {
        toast.success('Sale completed successfully')
        clearCart()
        setShowPayment(false)

        // Optionally print receipt
        // printReceipt(result.data)
      } else {
        toast.error(result.error || 'Failed to complete sale')
      }
    } catch (error) {
      toast.error('Failed to complete sale')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-full gap-4 p-4">
      {/* Left side - Product selection */}
      <div className="flex-1 flex flex-col gap-4">
        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products by name or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Product grid */}
        <ScrollArea className="flex-1">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredProducts.map((product) => (
              <Card
                key={product.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => addToCart(product)}
              >
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div className="font-semibold text-sm line-clamp-2">
                      {product.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {product.code}
                    </div>
                    <div className="text-lg font-bold text-primary">
                      ${product.selling_price.toFixed(2)}
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {product.unit}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Right side - Cart and checkout */}
      <div className="w-96 flex flex-col gap-4">
        {/* Shift info */}
        {activeShift ? (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Active Shift</div>
                  <div className="text-xs text-muted-foreground">
                    Opened: {new Date(activeShift.opened_at).toLocaleTimeString()}
                  </div>
                </div>
                <Badge variant="default">Open</Badge>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <div className="text-sm font-medium text-destructive">
                  No Active Shift
                </div>
                <Button
                  size="sm"
                  className="mt-2"
                  onClick={() => setShowShiftDialog(true)}
                >
                  Open Shift
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Cart */}
        <Card className="flex-1 flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                Cart ({itemCount})
              </CardTitle>
              {cart.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearCart}
                  className="h-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col p-4 pt-0">
            {cart.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-muted-foreground">
                Cart is empty
              </div>
            ) : (
              <>
                <ScrollArea className="flex-1 -mx-4 px-4">
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.product.id}
                        className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {item.product.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            ${item.unit_price.toFixed(2)} × {item.quantity}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.product.id, -1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center font-medium">
                            {item.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.product.id, 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => removeFromCart(item.product.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                        <div className="font-bold text-sm w-20 text-right">
                          ${item.total_price.toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>

                {/* Total */}
                <div className="mt-4 pt-4 border-t space-y-2">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Checkout buttons */}
                <div className="mt-4 space-y-2">
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => setShowPayment(true)}
                    disabled={!activeShift || loading}
                  >
                    <CreditCard className="mr-2 h-5 w-5" />
                    Checkout
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment dialog */}
      {showPayment && (
        <PaymentDialog
          open={showPayment}
          onClose={() => setShowPayment(false)}
          totalAmount={subtotal}
          onComplete={handlePaymentComplete}
          loading={loading}
        />
      )}

      {/* Shift dialog */}
      {showShiftDialog && (
        <ShiftDialog
          open={showShiftDialog}
          onClose={() => setShowShiftDialog(false)}
          onShiftOpened={(shift) => {
            setActiveShift(shift)
            setShowShiftDialog(false)
          }}
        />
      )}
    </div>
  )
}
