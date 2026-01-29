'use client'

import { useState, useMemo } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Search, Plus, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'

// Reusing same order for consistency
const CATEGORY_GROUPS = [
    { id: 'all', label: 'الكل' },
    { id: 'ice_cream', label: 'آيس كريم' },
    { id: 'sauces', label: 'صوصات' },
    { id: 'resources', label: 'مستلزمات' },
    { id: 'barista', label: 'باريستا' },
    { id: 'canned', label: 'معلبات' },
]

interface ProductSelectorProps {
    products: any[]
    selectedItems: Map<string, number>
    onUpdateQuantity: (productId: string, quantity: number) => void
}

export function ProductSelector({ products, selectedItems, onUpdateQuantity }: ProductSelectorProps) {
    // Deduplicate products by ID to prevent key collisions
    const uniqueProducts = useMemo(() => {
        const seen = new Set()
        return products.filter(p => {
            if (seen.has(p.id)) return false
            seen.add(p.id)
            return true
        })
    }, [products])

    const [searchQuery, setSearchQuery] = useState('')
    const [activeTab, setActiveTab] = useState('ice_cream')

    // 5 Groups Categorization Logic (Direct Mapping)
    const categorizeProduct = (p: any): string => {
        const categoryId = p.category_id || ''

        if (categoryId === 'cat_ice_cream') return 'ice_cream'
        if (categoryId === 'cat_liquids_sauces') return 'sauces'
        if (categoryId === 'cat_canned') return 'canned'
        if (categoryId === 'cat_barista') return 'barista'
        if (categoryId === 'cat_resources') return 'resources'

        return 'other'
    }

    // Filter Logic
    const filteredProducts = useMemo(() => {
        return uniqueProducts.filter(p => {
            // 1. Search Filter
            const searchMatch = !searchQuery ||
                (p.name && p.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (p.code && p.code.toLowerCase().includes(searchQuery.toLowerCase()))

            if (!searchMatch) return false

            // 2. Category Filter
            if (activeTab === 'all') return true

            const category = categorizeProduct(p)

            // Map internal logic to tabs
            if (activeTab === 'ice_cream' && category === 'ice_cream') return true
            if (activeTab === 'sauces' && category === 'sauces') return true
            if (activeTab === 'canned' && category === 'canned') return true
            if (activeTab === 'barista' && category === 'barista') return true
            if (activeTab === 'resources' && category === 'resources') return true

            return false
        })
    }, [uniqueProducts, searchQuery, activeTab])

    const handleIncrement = (pid: string) => {
        // Force new reference to avoid state staleness
        const current = selectedItems.get(pid) || 0
        onUpdateQuantity(pid, current + 1)
    }

    const handleDecrement = (pid: string) => {
        const current = selectedItems.get(pid) || 0
        if (current > 0) {
            onUpdateQuantity(pid, current - 1)
        }
    }

    return (
        <div className="flex flex-col h-full space-y-4">
            {/* Controls */}
            <div className="space-y-2 shrink-0">
                <div className="relative">
                    <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="ابحث باسم المنتج أو الكود..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pr-9 h-10 bg-background"
                    />
                </div>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="w-full justify-start overflow-x-auto no-scrollbar bg-muted/50 p-1 h-11">
                        {CATEGORY_GROUPS.map(cat => (
                            <TabsTrigger
                                key={cat.id}
                                value={cat.id}
                                className="whitespace-nowrap px-4 py-2 text-sm"
                            >
                                {cat.label}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>
            </div>

            {/* Grid */}
            <div className="flex-1 overflow-y-auto min-h-[300px] pb-24">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 content-start">
                    {filteredProducts.length === 0 ? (
                        <div className="col-span-full text-center py-10 text-muted-foreground">
                            لا توجد منتجات مطابقة في قسم {CATEGORY_GROUPS.find(c => c.id === activeTab)?.label}
                        </div>
                    ) : (
                        filteredProducts.map(product => {
                            const qty = selectedItems.get(product.id) || 0
                            const isSelected = qty > 0

                            return (
                                <div key={product.id} className={cn(
                                    "border rounded-lg p-3 flex flex-col justify-between transition-all bg-card shadow-sm",
                                    isSelected && "border-primary bg-primary/5 ring-1 ring-primary/20"
                                )}>
                                    <div className="mb-3">
                                        <div className="flex justify-between items-start gap-2 mb-1">
                                            <h4 className="font-semibold text-sm line-clamp-2 leading-snug text-foreground" title={product.name}>
                                                {product.name}
                                            </h4>
                                            {product.code && (
                                                <Badge variant="outline" className="text-[10px] h-5 px-1 font-mono shrink-0">
                                                    {product.code}
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground">{product.category_id?.replace('cat_', '')}</p>
                                    </div>

                                    <div className="flex items-center justify-between mt-auto pt-2 border-t border-border/50">
                                        <div className="text-xs font-medium text-muted-foreground">
                                            {product.unit || 'Unit'}
                                        </div>
                                        <div className="flex items-center gap-1 border rounded-md bg-background shadow-sm">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                                                onClick={() => handleDecrement(product.id)}
                                                disabled={qty === 0}
                                            >
                                                <Minus className="h-4 w-4" />
                                            </Button>
                                            <div className="w-10 text-center text-sm font-bold tabular-nums">
                                                {qty}
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary"
                                                onClick={() => handleIncrement(product.id)}
                                            >
                                                <Plus className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>
            </div>
        </div>
    )
}
