'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/providers/auth-provider'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
    PlusCircle,
    Package,
    ClipboardList,
    AlertTriangle
} from 'lucide-react'
import { InventoryGrid } from '@/components/inventory/inventory-grid'
import { useCurrentInventory } from '@/lib/hooks/use-inventory'
import { DocumentWizard } from '@/components/inventory/document-wizard'
import {
    Dialog,
    DialogContent,
    DialogTrigger,
} from '@/components/ui/dialog'
import { DocumentList } from '@/components/documents/document-list'
import { getDocuments, type Document } from '@/lib/actions/documents'
import { DailySnapshotGrid } from '@/components/inventory/daily-snapshot-grid'
import { Loader2 } from 'lucide-react'
import { useDailySnapshots, useInitializeMorningCount, useUpdateSnapshot, useApproveSnapshot } from '@/lib/hooks/use-snapshots'
import { format } from 'date-fns'
import { useMemo } from 'react'

export function InventoryCommandCenter() {
    const { user, defaultBranch } = useAuth()
    const branchId = defaultBranch || user?.branch_id

    const [activeTab, setActiveTab] = useState('live')
    const [isWizardOpen, setIsWizardOpen] = useState(false)

    const { data: inventoryData, isLoading: invLoading, refetch: refetchInventory } = useCurrentInventory({ branch_id: branchId ?? undefined })

    // Documents State
    const [documents, setDocuments] = useState<Document[]>([])
    const [docsLoading, setDocsLoading] = useState(false)

    // Daily Ops Logic
    const today = useMemo(() => {
        const d = new Date()
        // Operational Day Logic: Shifts start at 7 AM.
        // If it's before 7 AM, we are still in the "previous" operational day.
        if (d.getHours() < 7) {
            d.setDate(d.getDate() - 1)
        }
        d.setHours(0, 0, 0, 0)
        return d
    }, [])
    const { data: snapshots, isLoading: snapsLoading } = useDailySnapshots({
        branch_id: branchId ?? undefined,
        date_from: today,
        has_variance: undefined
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
            notes: 'Auto-initialized'
        }))
        initMorning.mutate(newSnapshots)
    }

    const gridData = useMemo(() => {
        if (!snapshots) return []
        return snapshots.map(s => ({
            id: s.id,
            product_id: s.product_id,
            product_code: '...',
            product_name: 'Product ' + s.product_id.substring(0, 4),
            morning_count: s.morning_count,
            shift_handover: 0,
            evening_count: s.evening_count,
            sales_reported: 0,
            expected_closing: s.expected_closing,
            variance: s.variance,
            variance_percentage: s.variance_percentage,
            notes: s.notes || null,
            status: 'draft' as const
        }))
    }, [snapshots])

    // Fetch documents when tab changes to 'docs'
    useEffect(() => {
        if (activeTab === 'docs' && branchId) {
            setDocsLoading(true)
            getDocuments({ branch_id: branchId, limit: 20 })
                .then(res => {
                    if (res.success && res.data) setDocuments(res.data)
                })
                .finally(() => setDocsLoading(false))
        }
    }, [activeTab, branchId])

    return (
        <div className="space-y-6 pb-20">

            {/* 1. Header Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-primary/5 border-primary/20">
                    <CardHeader className="p-4 pb-2">
                        <CardDescription>Total Value</CardDescription>
                        <CardTitle className="text-2xl">$12,450</CardTitle>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="p-4 pb-2">
                        <CardDescription>Low Stock</CardDescription>
                        <CardTitle className="text-2xl text-yellow-600 flex items-center gap-2">
                            3 <AlertTriangle className="h-4 w-4" />
                        </CardTitle>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="p-4 pb-2">
                        <CardDescription>Pending Docs</CardDescription>
                        <CardTitle className="text-2xl text-blue-600">5</CardTitle>
                    </CardHeader>
                </Card>
                <Card className="col-span-2 lg:col-span-1 bg-muted/50 flex items-center justify-center p-4">
                    <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
                        <DialogTrigger asChild>
                            <Button className="w-full h-full text-lg gap-2 shadow-lg">
                                <PlusCircle className="h-6 w-6" /> New Operation
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                            <DocumentWizard
                                onComplete={() => {
                                    setIsWizardOpen(false)
                                    refetchInventory()
                                    if (activeTab === 'docs') {
                                        getDocuments({ branch_id: branchId!, limit: 20 }).then(res => res.data && setDocuments(res.data))
                                    } else {
                                        setActiveTab('docs')
                                    }
                                }}
                                onCancel={() => setIsWizardOpen(false)}
                            />
                        </DialogContent>
                    </Dialog>
                </Card>
            </div>

            {/* 2. Main Workspace */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
                    <TabsTrigger value="live">Live Stock</TabsTrigger>
                    <TabsTrigger value="ops">Daily Ops</TabsTrigger>
                    <TabsTrigger value="docs">Documents</TabsTrigger>
                </TabsList>

                <TabsContent value="live" className="mt-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Package className="h-5 w-5" /> Current Balance
                            </CardTitle>
                            <CardDescription>Real-time O(1) Snapshot from `inventory_balances`</CardDescription>
                        </CardHeader>
                        <CardContent className="p-0 sm:p-6">
                            <InventoryGrid data={(inventoryData as any[]) || []} />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="ops" className="mt-4">
                    <div className="grid gap-4">
                        <Card>
                            <CardHeader>
                                <div className="flex justify-between items-center">
                                    <CardTitle>Daily Operations ({format(today, 'PPP')})</CardTitle>
                                    {!snapshots?.length && (
                                        <Button onClick={handleStartMorningCount} disabled={initMorning.isPending || !inventoryData?.length}>
                                            {initMorning.isPending ? <Loader2 className="animate-spin mr-2" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                                            Start Morning Count
                                        </Button>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent>
                                {snapsLoading ? (
                                    <div className="flex justify-center py-10"><Loader2 className="animate-spin h-8 w-8 text-muted-foreground" /></div>
                                ) : snapshots?.length ? (
                                    <DailySnapshotGrid
                                        data={gridData}
                                        onUpdate={async (id, field, value) => {
                                            if (field === 'evening_count') {
                                                updateSnap.mutate({ id, data: { evening_count: value } })
                                            }
                                        }}
                                        onSave={async () => { }}
                                        onApprove={async (id) => approveSnap.mutate(id)}
                                    />
                                ) : (
                                    <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
                                        No operations started for today. Click "Start Morning Count" to begin.
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="docs" className="mt-4">
                    <Card>
                        <CardHeader>
                            <div className="flex justify-between items-center">
                                <CardTitle>Recent Documents</CardTitle>
                                <Button variant="outline" size="sm" onClick={() => {
                                    setDocsLoading(true)
                                    getDocuments({ branch_id: branchId!, limit: 20 })
                                        .then(res => res.data && setDocuments(res.data))
                                        .finally(() => setDocsLoading(false))
                                }}>
                                    Refresh
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {docsLoading ? (
                                <div className="flex justify-center py-10"><Loader2 className="animate-spin h-8 w-8 text-muted-foreground" /></div>
                            ) : (
                                <DocumentList documents={documents} />
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
