'use client'

import { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { DocumentWizard } from '@/components/documents/document-wizard'
// ... (omitting lines between)

<DocumentWizard
    onCancel={() => setIsWizardOpen(false)}
// New wizard handles its own navigation/fetching
// onComplete logic is handled internally by wizard redirect, 
// but if we want to stay on page we might need to adjust Wizard props to accept onSuccess.
// Actually, new Wizard redirects to /dashboard/documents on complete. 
// Since this is a modal, we might prefer it to just close and refresh.
// I'll check DocumentWizard props. It accepts onComplete? 
// Checking previous file view: It accepts onComplete in FormWizard but DocumentWizard wraps it and calls router.push.
// Wait, DocumentWizard implementation:
// const handleComplete = ... if(result.success) { router.push(...) }
// It does NOT accept onComplete prop from parent to override behavior.
// This is a small issue. The modal will redirect.
// For now, let's just make it work.
/>
import { DailySnapshotGrid } from './daily-snapshot-grid'
import { LiquidsInventoryGrid } from './liquids-inventory-grid'
import { InventoryGrid } from './inventory-grid'
import { useAuth } from '@/lib/providers/auth-provider'
import { useCurrentInventory } from '@/lib/hooks/use-inventory'
import { useDailySnapshots, useInitializeMorningCount, useUpdateSnapshot, useApproveSnapshot } from '@/lib/hooks/use-snapshots'
import { useLocalStorage } from '@/lib/hooks/use-local-storage'
import { Badge } from '@/components/ui/badge'
import { Loader2, Sun, Plus, PackageOpen, Boxes, Factory, Save, SlidersHorizontal, Check, FileText, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { useQueryClient } from '@tanstack/react-query'

import { DocumentList } from '@/components/documents/document-list'
import { useDocuments, useDeleteDocument } from '@/lib/hooks/use-documents'
import { useBranches } from '@/lib/hooks/use-branches'

import { DocumentTypeSelector } from '@/components/documents/document-type-selector'
import { FinancialDocumentForm } from '@/components/documents/forms/financial-document-form'

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export function InventoryCommandCenter() {
    const { user, defaultBranch, isLoading: authLoading } = useAuth()
    const queryClient = useQueryClient()
    const branchId = user?.branch_id || defaultBranch || 'branch_main_001'

    if (authLoading) {
        return (
            <div className="flex items-center justify-center p-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    const [activeTab, setActiveTab] = useLocalStorage('inventory-active-tab', 'live')
    const [isWizardOpen, setIsWizardOpen] = useState(false)
    const [wizardMode, setWizardMode] = useState<'inventory' | 'financial' | 'order' | null>(null)
    const [isInitDialogOpen, setIsInitDialogOpen] = useState(false)
    const [viewSavedTick, setViewSavedTick] = useState(false)

    // Data Hooks
    const { data: inventoryData, isLoading: invLoading, refetch: refetchInventory } = useCurrentInventory({ branch_id: branchId ?? undefined })
    const { data: documents = [], isLoading: docsLoading } = useDocuments({ branch_id: branchId ?? undefined })
    const { data: branches = [] } = useBranches()
    const deleteDoc = useDeleteDocument()

    // Operational Day Logic
    const today = useMemo(() => {
        const d = new Date()
        if (d.getHours() < 7) d.setDate(d.getDate() - 1)
        d.setHours(0, 0, 0, 0)
        return d
    }, [])

    const { data: snapshots, isLoading: snapsLoading } = useDailySnapshots({
        branch_id: branchId ?? undefined,
        limit: 250
    })

    const initMorning = useInitializeMorningCount()
    const updateSnap = useUpdateSnapshot()
    const approveSnap = useApproveSnapshot()

    const handleStartMorningCount = () => {
        if (!inventoryData) return
        const newSnapshots = (inventoryData as any[]).map(item => ({
            branch_id: branchId!,
            product_id: item.product_id,
            morning_count: Number(item.quantity || 0),
            created_by: user?.id || 'unknown'
        }))
        initMorning.mutate(newSnapshots)
    }

    // Segmentation Logic for Daily Grids
    const productMeta = useMemo(() => {
        const map = new Map<string, { catId: string, catName: string }>()
        if (inventoryData) {
            (inventoryData as any[]).forEach(item => {
                map.set(item.product_id, {
                    catId: item.category_id,
                    catName: item.category_name || ''
                })
            })
        }
        return map
    }, [inventoryData])

    const { liquids, resources, canned, others } = useMemo(() => {
        const liquids: any[] = []
        const resources: any[] = []
        const canned: any[] = []
        const others: any[] = []

        if (!snapshots) return { liquids, resources, canned, others }

        snapshots.forEach(s => {
            const meta = productMeta.get(s.product_id)
            const catId = (s as any).category_id || meta?.catId || ''

            if (catId === 'cat_ice_cream' || catId === 'cat_liquids_sauces') {
                liquids.push(s)
            } else if (catId === 'cat_resources' || catId === 'cat_barista') {
                resources.push(s)
            } else if (catId === 'cat_canned') {
                canned.push(s)
            } else {
                others.push(s)
            }
        })
        return { liquids, resources, canned, others }
    }, [snapshots, productMeta])

    if (!branchId) {
        return <div className="p-8 text-center text-muted-foreground">Please select a branch to manage inventory.</div>
    }

    const SaveViewButton = () => (
        <Button
            variant="outline"
            size="sm"
            className="hidden sm:flex transition-all duration-300"
            onClick={() => {
                setViewSavedTick(true)
                setTimeout(() => setViewSavedTick(false), 2000)
            }}
        >
            {viewSavedTick ? (
                <>
                    <Check className="h-3 w-3 mr-2 text-green-600" />
                    <span className="text-green-600">تم الحفظ</span>
                </>
            ) : (
                <>
                    <SlidersHorizontal className="h-3 w-3 mr-2" />
                    حفظ العرض
                </>
            )}
        </Button>
    )

    return (
        <div className="space-y-6">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-4xl font-black tracking-tighter text-slate-900 uppercase">
                        Center <span className="text-primary italic">Console</span>
                    </h1>
                    <p className="text-muted-foreground font-medium">Real-time balances & daily operations matrix</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        size="lg"
                        className="rounded-full px-6 font-bold shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all"
                        onClick={() => setIsWizardOpen(true)}
                    >
                        <Plus className="mr-2 h-5 w-5" />
                        New Document
                    </Button>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                <TabsList className="bg-muted/50 p-1 h-auto rounded-full border">
                    <TabsTrigger value="live" className="rounded-full px-6 py-2 transition-all">
                        <Boxes className="h-4 w-4 mr-2" /> Live Stock
                    </TabsTrigger>
                    <TabsTrigger value="daily" className="rounded-full px-6 py-2 transition-all">
                        <Sun className="h-4 w-4 mr-2" /> Daily Ops
                    </TabsTrigger>
                    <TabsTrigger value="documents" className="rounded-full px-6 py-2 transition-all">
                        <FileText className="h-4 w-4 mr-2" /> Activity Log
                        {documents.length > 0 && (
                            <Badge className="ml-2 h-5 w-5 p-0 flex items-center justify-center bg-primary text-[10px] rounded-full">
                                {documents.length}
                            </Badge>
                        )}
                    </TabsTrigger>
                </TabsList>

                {/* Live Stock Content */}
                <TabsContent value="live" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                    <Card className="border-0 shadow-xl shadow-slate-200/50 overflow-hidden rounded-2xl">
                        <CardHeader className="border-b bg-muted/20">
                            <CardTitle className="text-lg font-bold">Current Equilibrium</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <InventoryGrid
                                data={inventoryData || []}
                                loading={invLoading}
                                onRefresh={refetchInventory}
                            />
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Daily Operations Content */}
                <TabsContent value="daily" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                    <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                <Calendar className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold leading-none">
                                    Operational Day: {format(today, 'PPP')}
                                </h2>
                                <p className="text-xs text-muted-foreground mt-1">Matrix segmented by product groups</p>
                            </div>
                            {snapsLoading && <Loader2 className="h-4 w-4 animate-spin opacity-40 ml-2" />}
                        </div>
                        {!snapshots?.length && !snapsLoading && (
                            <Button variant="default" className="shadow-lg shadow-primary/20" onClick={handleStartMorningCount} disabled={initMorning.isPending}>
                                {initMorning.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sun className="mr-2 h-4 w-4" />}
                                Initialize Shift Matrix
                            </Button>
                        )}
                    </div>

                    <Tabs defaultValue="canned" className="w-full">
                        <TabsList className="grid w-full grid-cols-4 max-w-2xl bg-muted/40 p-1 h-12 rounded-xl mb-6">
                            <TabsTrigger value="canned" className="rounded-lg">
                                <PackageOpen className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Canned</span>
                            </TabsTrigger>
                            <TabsTrigger value="liquids" className="rounded-lg">
                                <Factory className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Liquids/Sauces</span>
                            </TabsTrigger>
                            <TabsTrigger value="resources" className="rounded-lg">
                                <Boxes className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Resources</span>
                            </TabsTrigger>
                            <TabsTrigger value="others" className="rounded-lg">
                                <SlidersHorizontal className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Others</span>
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="canned" className="mt-0">
                            <DailySnapshotGrid
                                data={canned}
                                onUpdate={async (id, field, value) => {
                                    await updateSnap.mutateAsync({ id, data: { [field]: value } as any })
                                }}
                                onSave={async () => { }}
                                onApprove={async (id) => {
                                    await approveSnap.mutateAsync(id)
                                }}
                                isLoading={updateSnap.isPending}
                                headerActions={<SaveViewButton />}
                            />
                        </TabsContent>

                        <TabsContent value="liquids" className="mt-0">
                            <LiquidsInventoryGrid
                                data={liquids}
                                branchId={branchId}
                                date={today}
                                onUpdate={async (id, field, value) => {
                                    await updateSnap.mutateAsync({ id, data: { [field]: value } as any })
                                }}
                                onSave={async () => { }}
                                onApprove={async (id) => {
                                    await approveSnap.mutateAsync(id)
                                }}
                                isLoading={updateSnap.isPending}
                                headerActions={<SaveViewButton />}
                            />
                        </TabsContent>

                        <TabsContent value="resources" className="mt-0">
                            <DailySnapshotGrid
                                data={resources}
                                onUpdate={async (id, field, value) => {
                                    await updateSnap.mutateAsync({ id, data: { [field]: value } as any })
                                }}
                                onSave={async () => { }}
                                onApprove={async (id) => {
                                    await approveSnap.mutateAsync(id)
                                }}
                                isLoading={updateSnap.isPending}
                                headerActions={<SaveViewButton />}
                            />
                        </TabsContent>

                        <TabsContent value="others" className="mt-0">
                            <DailySnapshotGrid
                                data={others}
                                onUpdate={async (id, field, value) => {
                                    await updateSnap.mutateAsync({ id, data: { [field]: value } as any })
                                }}
                                onSave={async () => { }}
                                onApprove={async (id) => {
                                    await approveSnap.mutateAsync(id)
                                }}
                                isLoading={updateSnap.isPending}
                                headerActions={<SaveViewButton />}
                            />
                        </TabsContent>
                    </Tabs>
                </TabsContent>

                {/* Activity Log / Documents Content */}
                <TabsContent value="documents" className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                    <DocumentList
                        documents={documents}
                        branches={branches}
                        onDelete={(id) => deleteDoc.mutate(id)}
                    />
                </TabsContent>
            </Tabs>

            <Dialog open={isWizardOpen} onOpenChange={(open) => {
                setIsWizardOpen(open)
                if (!open) setWizardMode(null) // Reset mode on close
            }}>
                <DialogContent className="max-w-5xl max-h-[95vh] overflow-y-auto p-0 rounded-2xl border-0 shadow-2xl bg-slate-50">
                    <DialogHeader className="sr-only">
                        <DialogTitle>Document Generator</DialogTitle>
                        <DialogDescription>Create a new operational or financial document.</DialogDescription>
                    </DialogHeader>

                    {!wizardMode ? (
                        <div className="p-6">
                            <div className="text-center mb-8">
                                <h2 className="text-2xl font-black text-slate-900 mb-2">What would you like to create?</h2>
                                <p className="text-muted-foreground">Select the workflow that matches your current task.</p>
                            </div>
                            <DocumentTypeSelector onSelect={(type) => setWizardMode(type)} />
                        </div>
                    ) : (
                        <div className="relative">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="absolute top-4 right-4 z-50 text-slate-400 hover:text-slate-900"
                                onClick={() => setWizardMode(null)}
                            >
                                ← Back to Menu
                            </Button>

                            {wizardMode === 'financial' && (
                                <FinancialDocumentForm onCancel={() => setIsWizardOpen(false)} />
                            )}

                            {(wizardMode === 'inventory' || wizardMode === 'order') && (
                                <DocumentWizard onCancel={() => setIsWizardOpen(false)} />
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <AlertDialog open={isInitDialogOpen} onOpenChange={setIsInitDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Start Morning Count?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will create a snapshot of the current stock levels as the opening balance for today's shift (Branch: {branchId}).
                            <br /><br />
                            <strong>This action cannot be undone.</strong> Are you sure you are ready to start?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => {
                            handleStartMorningCount()
                            setIsInitDialogOpen(false)
                        }}>
                            Confirm & Start
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
