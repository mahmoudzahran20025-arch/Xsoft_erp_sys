'use client'

import { useState } from 'react'
import { Sidebar, MobileSidebar } from './sidebar'
import { Header } from './header'
import { cn } from '@/lib/utils'

interface DashboardLayoutProps {
  children: React.ReactNode
  currentBranch?: string
  branches?: Array<{ id: string; name: string }>
  onBranchChange?: (branchId: string) => void
}

export function DashboardLayout({
  children,
  currentBranch,
  branches,
  onBranchChange,
}: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  return (
    <div className="relative min-h-screen">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {/* Mobile Sidebar */}
      <MobileSidebar
        open={mobileSidebarOpen}
        onOpenChange={setMobileSidebarOpen}
      />

      {/* Main Content */}
      <div
        className={cn(
          'transition-all duration-300',
          'lg:pl-64',
          sidebarCollapsed && 'lg:pl-16'
        )}
      >
        <Header
          onMenuClick={() => setMobileSidebarOpen(true)}
          currentBranch={currentBranch}
          branches={branches}
          onBranchChange={onBranchChange}
        />

        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
