'use client'

import { useState, useEffect } from 'react'
import { type Branch } from '@/db/schema'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Building2 } from 'lucide-react'

interface BranchSelectorProps {
  branches: Branch[]
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  className?: string
}

export function BranchSelector({
  branches,
  value,
  onValueChange,
  placeholder = 'Select branch',
  className,
}: BranchSelectorProps) {
  const [selectedBranch, setSelectedBranch] = useState<string | undefined>(value)

  useEffect(() => {
    setSelectedBranch(value)
  }, [value])

  const handleValueChange = (newValue: string) => {
    setSelectedBranch(newValue)
    onValueChange?.(newValue)
  }

  return (
    <Select value={selectedBranch} onValueChange={handleValueChange}>
      <SelectTrigger className={className}>
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4" />
          <SelectValue placeholder={placeholder} />
        </div>
      </SelectTrigger>
      <SelectContent>
        {branches.length === 0 ? (
          <div className="px-2 py-1.5 text-sm text-muted-foreground">
            No branches available
          </div>
        ) : (
          branches.map((branch) => (
            <SelectItem key={branch.id} value={branch.id}>
              <div className="flex items-center gap-2">
                <span className="font-medium">{branch.code}</span>
                <span className="text-muted-foreground">-</span>
                <span>{branch.name}</span>
              </div>
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  )
}
