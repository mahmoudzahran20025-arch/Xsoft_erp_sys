'use client'

import { useState, useEffect } from 'react'
import { Sidebar, MobileSidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { BottomNav } from '@/components/layout/bottom-nav'
import { SkipNav } from '@/components/layout/skip-nav'
import { KeyboardShortcutsDialog } from '@/components/layout/keyboard-shortcuts-dialog'
import { useGlobalKeyboardShortcuts } from '@/lib/hooks/use-keyboard-shortcuts'
import { usePathname } from 'next/navigation'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const pathname = usePathname()

  // Enable global keyboard shortcuts
  useGlobalKeyboardShortcuts()

  // Close mobile sidebar when route changes
  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [pathname])

  // Handle responsive sidebar collapse on window resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarCollapsed(false)
      }
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return (
    <div className="min-h-screen bg-background">
      {/* Skip Navigation Link */}
      <SkipNav />

      {/* Keyboard Shortcuts Dialog */}
      <KeyboardShortcutsDialog />

      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar collapsed={sidebarCollapsed} />
      </div>

      {/* Mobile Sidebar */}
      <MobileSidebar
        open={mobileSidebarOpen}
        onOpenChange={setMobileSidebarOpen}
      />

      {/* Main Content */}
      <div
        className={`transition-all duration-300 ${
          sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'
        }`}
      >
        <Header onMenuClick={() => setMobileSidebarOpen(true)} />
        
        {/* Main content with bottom padding on mobile for bottom nav */}
        <main id="main-content" className="p-4 pb-20 md:p-6 lg:p-8 lg:pb-8" role="main">
          {children}
        </main>
      </div>

      {/* Bottom Navigation for Mobile */}
      <BottomNav onMoreClick={() => setMobileSidebarOpen(true)} />
    </div>
  )
}
