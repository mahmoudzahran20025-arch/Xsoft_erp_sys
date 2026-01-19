'use client'

import { Menu, Search, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { UserButton } from '@clerk/nextjs'
import { format } from 'date-fns'
import { NotificationCenterWrapper } from '@/components/notifications/notification-center-wrapper'

interface HeaderProps {
  onMenuClick?: () => void
  currentBranch?: string
  branches?: Array<{ id: string; name: string }>
  onBranchChange?: (branchId: string) => void
}

export function Header({
  onMenuClick,
  currentBranch = 'Main Branch',
  branches = [],
  onBranchChange,
}: HeaderProps) {
  const currentDate = format(new Date(), 'EEEE, MMMM d, yyyy')

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 sm:gap-4 border-b bg-background px-3 sm:px-4 lg:px-6" role="banner">
      {/* Mobile Menu Button */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden touch-manipulation"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </Button>

      {/* Branch Selector */}
      {branches.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2 touch-manipulation" aria-label={`Current branch: ${currentBranch}. Click to change branch`}>
              <span className="hidden sm:inline">{currentBranch}</span>
              <span className="sm:hidden">Branch</span>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48" role="menu" aria-label="Branch selection">
            <DropdownMenuLabel>Select Branch</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {branches.map((branch) => (
              <DropdownMenuItem
                key={branch.id}
                onClick={() => onBranchChange?.(branch.id)}
                className="touch-manipulation min-h-[44px]"
                role="menuitem"
              >
                {branch.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <div className="flex items-center gap-2 rounded-md border px-3 py-2 min-h-[44px]" role="status" aria-label={`Current branch: ${currentBranch}`}>
          <span className="text-sm font-medium truncate max-w-[120px] sm:max-w-none">{currentBranch}</span>
        </div>
      )}

      {/* Current Date */}
      <div className="hidden text-sm text-muted-foreground md:block" role="status" aria-label={`Current date: ${currentDate}`}>
        {currentDate}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Global Search */}
      <div className="relative hidden w-full max-w-md lg:block" role="search">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          placeholder="Search products, documents..."
          className="pl-9"
          aria-label="Search products and documents"
        />
      </div>

      {/* Notifications */}
      <NotificationCenterWrapper />

      {/* User Menu */}
      <div aria-label="User account menu">
        <UserButton
          afterSignOutUrl="/sign-in"
          appearance={{
            elements: {
              avatarBox: 'h-9 w-9 sm:h-10 sm:w-10',
            },
          }}
        />
      </div>
    </header>
  )
}
