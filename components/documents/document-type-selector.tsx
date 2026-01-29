'use client'

import React from 'react'
import {
    FileText,
    ShoppingCart,
    ArrowRightLeft,
    Truck,
    Factory,
    DollarSign,
    Receipt,
    PackageSearch
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface DocumentTypeSelectorProps {
    onSelect: (type: 'inventory' | 'financial' | 'order') => void
}

export function DocumentTypeSelector({ onSelect }: DocumentTypeSelectorProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4">
            {/* OPTION 1: INVENTORY OPS */}
            <button
                onClick={() => onSelect('inventory')}
                className="group text-left transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02]"
            >
                <Card className="h-full border-2 border-transparent hover:border-blue-500/20 shadow-lg hover:shadow-xl bg-gradient-to-br from-white to-blue-50/30">
                    <CardHeader>
                        <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center mb-4 group-hover:bg-blue-600 transition-colors duration-300">
                            <ArrowRightLeft className="w-6 h-6 text-blue-600 group-hover:text-white" />
                        </div>
                        <CardTitle className="text-xl group-hover:text-blue-700 transition-colors">Logistics & Inventory</CardTitle>
                        <CardDescription>
                            Movements affecting stock levels.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm text-slate-500">
                        <div className="flex items-center gap-2">
                            <Truck className="w-4 h-4 text-blue-400" /> Transfers
                        </div>
                        <div className="flex items-center gap-2">
                            <PackageSearch className="w-4 h-4 text-orange-400" /> Waste / Returns
                        </div>
                        <div className="flex items-center gap-2">
                            <Factory className="w-4 h-4 text-slate-400" /> Production Log
                        </div>
                    </CardContent>
                </Card>
            </button>

            {/* OPTION 2: FINANCIAL */}
            <button
                onClick={() => onSelect('financial')}
                className="group text-left transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02]"
            >
                <Card className="h-full border-2 border-transparent hover:border-emerald-500/20 shadow-lg hover:shadow-xl bg-gradient-to-br from-white to-emerald-50/30">
                    <CardHeader>
                        <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center mb-4 group-hover:bg-emerald-600 transition-colors duration-300">
                            <DollarSign className="w-6 h-6 text-emerald-600 group-hover:text-white" />
                        </div>
                        <CardTitle className="text-xl group-hover:text-emerald-700 transition-colors">Financial Records</CardTitle>
                        <CardDescription>
                            Expenses, bills, and miscellaneous receipts.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm text-slate-500">
                        <div className="flex items-center gap-2">
                            <Receipt className="w-4 h-4 text-emerald-400" /> Expenses / Bills
                        </div>
                        <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-green-400" /> Cash Receipts
                        </div>
                        <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-slate-400" /> Invoices (No Stock)
                        </div>
                    </CardContent>
                </Card>
            </button>

            {/* OPTION 3: COMMERCIAL / ORDERS (Future) */}
            <button
                onClick={() => onSelect('order')}
                className="group text-left transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02]"
            >
                <Card className="h-full border-2 border-transparent hover:border-purple-500/20 shadow-lg hover:shadow-xl bg-gradient-to-br from-white to-purple-50/30">
                    <CardHeader>
                        <div className="w-12 h-12 rounded-2xl bg-purple-100 flex items-center justify-center mb-4 group-hover:bg-purple-600 transition-colors duration-300">
                            <ShoppingCart className="w-6 h-6 text-purple-600 group-hover:text-white" />
                        </div>
                        <CardTitle className="text-xl group-hover:text-purple-700 transition-colors">Orders & Purchasing</CardTitle>
                        <CardDescription>
                            Commercial transactions with external parties.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm text-slate-500">
                        <div className="flex items-center gap-2">
                            <Truck className="w-4 h-4 text-purple-400" /> Purchase Orders
                        </div>
                        <div className="flex items-center gap-2">
                            <Factory className="w-4 h-4 text-indigo-400" /> Factory Requests
                        </div>
                        <div className="flex items-center gap-2 opacity-50">
                            <FileText className="w-4 h-4" /> Sales (Pos Only)
                        </div>
                    </CardContent>
                </Card>
            </button>
        </div>
    )
}
