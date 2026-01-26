'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
    ArrowLeft,
    ArrowRight,
    Truck,
    ArrowLeftRight,
    Trash2,
    CheckCircle2
} from 'lucide-react'
import { useAuth } from '@/lib/providers/auth-provider'
import { toast } from 'sonner'
import { createDocument } from '@/lib/actions/documents'

// Types
export type DocumentType = 'transfer' | 'return' | 'waste' | 'delivery'

export interface WizardState {
    type: DocumentType | null
    step: number
    destinationBranchId?: string
    items: Array<{
        productId: string
        quantity: number
        notes?: string
    }>
    notes?: string
    isSubmitting: boolean
}

// Props
interface DocumentWizardProps {
    products?: any[]
    branches?: any[] // For transfers
    onComplete?: () => void
    onCancel?: () => void
}

export function DocumentWizard({ products = [], branches = [], onComplete, onCancel }: DocumentWizardProps) {
    const { user } = useAuth()
    const [state, setState] = useState<WizardState>({
        type: null,
        step: 0, // 0: Select Type, 1: Details/Dest, 2: Add Items, 3: Review
        items: [],
        isSubmitting: false
    })

    // Steps Components
    const renderStep = () => {
        switch (state.step) {
            case 0:
                return (
                    <div className="grid grid-cols-1 gap-4 p-4 animate-in slide-in-from-right-4 fade-in duration-300">
                        <h3 className="text-lg font-semibold text-center mb-4">What do you want to do?</h3>
                        <TypeButton
                            icon={<Truck className="h-6 w-6" />}
                            title="Receive Delivery"
                            description="Inbound stock from Supplier or Factory"
                            onClick={() => setState(s => ({ ...s, type: 'delivery', step: 2 }))}
                        />
                        <TypeButton
                            icon={<ArrowLeftRight className="h-6 w-6" />}
                            title="Transfer Stock"
                            description="Send items to another branch"
                            onClick={() => setState(s => ({ ...s, type: 'transfer', step: 1 }))}
                        />
                        <TypeButton
                            icon={<Trash2 className="h-6 w-6" />}
                            title="Record Waste"
                            description="Damaged or expired items"
                            onClick={() => setState(s => ({ ...s, type: 'waste', step: 2 }))}
                        />
                        <TypeButton
                            icon={<ArrowLeft className="h-6 w-6" />}
                            title="Return to Factory"
                            description="Send items back to HQ"
                            onClick={() => setState(s => ({ ...s, type: 'return', step: 2 }))}
                        />
                    </div>
                )
            case 1:
                return (
                    <div className="p-4 space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                        <h3 className="text-lg font-semibold">Select Destination</h3>
                        <div className="grid gap-2">
                            {branches.filter(b => b.id !== user?.branch_id).map(b => (
                                <Button
                                    key={b.id}
                                    variant={state.destinationBranchId === b.id ? "default" : "outline"}
                                    className="justify-start h-auto py-3"
                                    onClick={() => setState(s => ({ ...s, destinationBranchId: b.id }))}
                                >
                                    <div className="text-left">
                                        <div className="font-medium">{b.name}</div>
                                        <div className="text-xs text-muted-foreground">{b.city}</div>
                                    </div>
                                </Button>
                            ))}
                        </div>
                        <div className="flex justify-between mt-6">
                            <Button variant="ghost" onClick={() => setState(s => ({ ...s, step: 0 }))}>Back</Button>
                            <Button
                                disabled={!state.destinationBranchId}
                                onClick={() => setState(s => ({ ...s, step: 2 }))}
                            >
                                Next <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )
            case 2:
                return (
                    <div className="p-4 h-full flex flex-col animate-in slide-in-from-right-4 fade-in duration-300">
                        <h3 className="text-lg font-semibold mb-4">Add Items</h3>
                        <div className="flex-1 overflow-y-auto min-h-[300px] border rounded-md p-2 bg-muted/10">
                            {state.items.length === 0 ? (
                                <div className="text-center text-muted-foreground py-10">No items added yet.</div>
                            ) : (
                                state.items.map((item, idx) => (
                                    <div key={idx} className="flex justify-between p-2 border-b last:border-0">
                                        <span>{products.find(p => p.id === item.productId)?.name || 'Unknown Item'}</span>
                                        <span className="font-mono">x{item.quantity}</span>
                                    </div>
                                ))
                            )}
                        </div>

                        <Button className="mt-4 w-full" variant="secondary" onClick={() => {
                            const randomProduct = products[Math.floor(Math.random() * products.length)];
                            if (randomProduct) {
                                setState(s => ({ ...s, items: [...s.items, { productId: randomProduct.id, quantity: 1 }] }))
                            } else {
                                toast.error("No products available")
                            }
                        }}>
                            + Add Random Item (Mock)
                        </Button>

                        <div className="flex justify-between mt-6">
                            <Button variant="ghost" onClick={() => setState(s => ({ ...s, step: state.type === 'transfer' ? 1 : 0 }))}>Back</Button>
                            <Button
                                disabled={state.items.length === 0}
                                onClick={() => setState(s => ({ ...s, step: 3 }))}
                            >
                                Review <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )
            case 3:
                return (
                    <div className="p-4 space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                        <div className="text-center space-y-2">
                            <CheckCircle2 className="h-12 w-12 text-primary mx-auto" />
                            <h3 className="text-xl font-bold">Ready to Submit?</h3>
                            <p className="text-muted-foreground text-sm">
                                This will create a <strong>{state.type?.toUpperCase()}</strong> document in <strong>DRAFT</strong> status.
                                You must review and POST it to update inventory.
                            </p>
                        </div>

                        <Card className="p-4 bg-muted/20">
                            <div className="flex justify-between text-sm">
                                <span>Items Count:</span>
                                <span className="font-medium">{state.items.length}</span>
                            </div>
                            <div className="flex justify-between text-sm mt-2">
                                <span>Total Qty:</span>
                                <span className="font-medium">{state.items.reduce((acc, i) => acc + i.quantity, 0)}</span>
                            </div>
                        </Card>

                        <div className="flex gap-3 mt-8">
                            <Button variant="outline" className="flex-1" onClick={() => setState(s => ({ ...s, step: 2 }))}>
                                Edit Items
                            </Button>
                            <Button
                                className="flex-1"
                                onClick={handleSubmit}
                                disabled={state.isSubmitting}
                            >
                                {state.isSubmitting ? 'Creating...' : 'Create Draft'}
                            </Button>
                        </div>
                    </div>
                )
            default:
                return null
        }
    }

    const handleSubmit = async () => {
        if (!user?.branch_id || !state.type) return
        setState(s => ({ ...s, isSubmitting: true }))

        try {
            const payload = {
                document_type: (state.type === 'delivery' ? 'receipt' : state.type) as any, // Cast to satisfy mismatched strict interaction, or better, update local type
                document_date: new Date(), // Action expects Date object
                branch_id: user.branch_id,
                destination_branch_id: state.destinationBranchId,
                items: state.items.map(i => ({
                    product_id: i.productId,
                    quantity: i.quantity,
                    unit_price: 0
                }))
            }

            const result = await createDocument(payload)

            if (result.success) {
                toast.success("Document created successfully")
                onComplete?.()
            } else {
                toast.error(result.error || "Failed to create document")
                setState(s => ({ ...s, isSubmitting: false }))
            }
        } catch (err: any) {
            toast.error(err.message || "Failed to create document")
            setState(s => ({ ...s, isSubmitting: false }))
        }
    }

    return (
        <Card className="w-full h-full border-0 shadow-none flex flex-col overflow-hidden">
            {/* Removed Fixed Positioning to allow Dialog content usage */}
            <div className="p-4 border-b flex items-center justify-between">
                <h2 className="font-semibold text-lg">
                    {state.step === 0 ? 'New Operation' :
                        state.type === 'transfer' ? 'Transfer Stock' :
                            state.type === 'delivery' ? 'Receive Delivery' : 'Operation'}
                </h2>
                {onCancel && (
                    <Button variant="ghost" size="icon" onClick={onCancel} className="h-8 w-8">
                        <span className="sr-only">Close</span>
                        ✕
                    </Button>
                )}
            </div>

            <div className="flex-1 overflow-y-auto">
                {renderStep()}
            </div>
        </Card>
    )
}

function TypeButton({ icon, title, description, onClick }: any) {
    return (
        <Button
            variant="outline"
            className="h-auto py-4 px-4 flex items-center gap-4 justify-start text-left hover:border-primary hover:bg-primary/5 transition-all"
            onClick={onClick}
        >
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                {icon}
            </div>
            <div>
                <div className="font-semibold text-base">{title}</div>
                <div className="text-sm text-muted-foreground font-normal">{description}</div>
            </div>
        </Button>
    )
}
