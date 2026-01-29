'use client'

import * as React from 'react'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Search, Building2, Phone, Mail, MapPin } from 'lucide-react'
import { useSuppliers } from '@/lib/hooks/use-suppliers'
import { format } from 'date-fns'

interface SuppliersListProps {
    onAddClick: () => void
}

export function SuppliersList({ onAddClick }: SuppliersListProps) {
    const { suppliers, isLoading } = useSuppliers()
    const [search, setSearch] = React.useState('')

    const filteredSuppliers = React.useMemo(() => {
        if (!search.trim()) return suppliers
        const lowerSearch = search.toLowerCase()
        return suppliers.filter(s =>
            s.name.toLowerCase().includes(lowerSearch) ||
            s.contact_person?.toLowerCase().includes(lowerSearch) ||
            s.email?.toLowerCase().includes(lowerSearch)
        )
    }, [suppliers, search])

    if (isLoading) {
        return <div className="p-8 text-center text-muted-foreground">Loading suppliers...</div>
    }

    return (
        <Card className="w-full">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>Suppliers</CardTitle>
                        <CardDescription>Manage your vendors and suppliers</CardDescription>
                    </div>
                    <Button onClick={onAddClick}>
                        <Plus className="mr-2 h-4 w-4" />
                        Add Supplier
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="flex items-center gap-4 mb-6">
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search suppliers..."
                            className="pl-9"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Contact Info</TableHead>
                                <TableHead>Tax ID</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Created</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredSuppliers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No suppliers found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredSuppliers.map((supplier) => (
                                    <TableRow key={supplier.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                                    <Building2 className="h-4 w-4" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">{supplier.name}</p>
                                                    {supplier.contact_person && (
                                                        <p className="text-xs text-muted-foreground">{supplier.contact_person}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="space-y-1 text-sm">
                                                {supplier.phone && (
                                                    <div className="flex items-center gap-2 text-muted-foreground">
                                                        <Phone className="h-3 w-3" />
                                                        {supplier.phone}
                                                    </div>
                                                )}
                                                {supplier.email && (
                                                    <div className="flex items-center gap-2 text-muted-foreground">
                                                        <Mail className="h-3 w-3" />
                                                        {supplier.email}
                                                    </div>
                                                )}
                                                {supplier.address && (
                                                    <div className="flex items-center gap-2 text-muted-foreground">
                                                        <MapPin className="h-3 w-3" />
                                                        <span className="truncate max-w-[200px]">{supplier.address}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {supplier.tax_id ? (
                                                <span className="font-mono text-sm">{supplier.tax_id}</span>
                                            ) : (
                                                <span className="text-muted-foreground text-sm italic">N/A</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={supplier.active ? 'default' : 'secondary'}>
                                                {supplier.active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground text-sm">
                                            {format(new Date(supplier.created_at), 'MMM d, yyyy')}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    )
}
