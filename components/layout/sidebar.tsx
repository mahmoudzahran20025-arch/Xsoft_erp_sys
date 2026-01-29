'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LucideIcon, LayoutDashboard, Package, FileText, ShoppingCart, Wallet, Users, CheckSquare, Bell, Settings, X, CreditCard, Shield, BarChart3, DollarSign } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ThemeToggle } from './theme-toggle'

export interface SidebarItem {
  label: string
  icon: LucideIcon
  href: string
  badge?: number
  children?: SidebarItem[]
}

interface SidebarProps {
  items?: SidebarItem[]
  collapsed?: boolean
  isLoading?: boolean
  onToggle?: () => void
}

const defaultItems: SidebarItem[] = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    href: '/dashboard',
  },
  {
    label: 'POS',
    icon: CreditCard,
    href: '/dashboard/pos',
  },
  {
    label: 'Inventory',
    icon: Package,
    href: '/dashboard/inventory',
  },
  {
    label: 'Documents',
    icon: FileText,
    href: '/dashboard/documents',
  },
  {
    label: 'Financials',
    icon: DollarSign,
    href: '/dashboard/financials',
  },
  {
    label: 'Sales',
    icon: ShoppingCart,
    href: '/dashboard/sales',
  },
  {
    label: 'Cash Shifts',
    icon: Wallet,
    href: '/dashboard/shifts',
  },
  {
    label: 'Reports',
    icon: BarChart3,
    href: '/dashboard/reports',
  },
  {
    label: 'Attendance',
    icon: Users,
    href: '/dashboard/attendance',
  },
  {
    label: 'Tasks',
    icon: CheckSquare,
    href: '/dashboard/tasks',
  },
  {
    label: 'Notifications',
    icon: Bell,
    href: '/dashboard/notifications',
  },
  {
    label: 'Audit Trail',
    icon: Shield,
    href: '/dashboard/audit',
  },
  {
    label: 'Settings',
    icon: Settings,
    href: '/dashboard/settings',
  },
]

import { useAuth } from '@/lib/providers/auth-provider'

export function Sidebar({ items = defaultItems, collapsed = false, isLoading = false }: SidebarProps) {
  const pathname = usePathname()
  const { user } = useAuth()

  // Filter items based on role
  const filteredItems = items.filter(item => {
    // Hide Financials from non-privileged roles (e.g. staff, factory)
    // Assuming 'admin', 'manager', 'accountant' (if exists) can see it.
    // 'staff', 'factory_manager' cannot.
    if (item.href === '/dashboard/financials') {
      if (!user) return false // No user, hide
      const role = user.role
      return ['admin', 'manager', 'owner'].includes(role)
    }
    // Hide Settings from non-admins/owners
    if (item.href === '/dashboard/settings') {
      if (!user) return false
      const role = user.role
      return ['admin', 'owner'].includes(role)
    }
    return true
  })

  // Prevent hydration mismatch by returning null or skeleton until client loads?
  // Actually, useAuth result might be null initially.
  // Sidebar is always rendered.
  // We should render full items if user is loading? No, hide sensitive.

  if (isLoading) {
    return (
      <aside
        role="navigation"
        aria-label="Main navigation"
        className={cn(
          'fixed left-0 top-0 z-40 h-screen border-r bg-background transition-all duration-300',
          collapsed ? 'w-16' : 'w-64'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          <div className="h-6 w-6 rounded bg-muted animate-pulse" />
          {!collapsed && <div className="h-6 w-24 rounded bg-muted animate-pulse" />}
        </div>
        <div className="space-y-2 p-2 mt-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-10 w-full rounded bg-muted animate-pulse" />
          ))}
        </div>
      </aside>
    )
  }

  return (
    <aside
      role="navigation"
      aria-label="Main navigation"
      className={cn(
        'fixed left-0 top-0 z-40 h-screen border-r bg-background transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className="flex h-16 items-center justify-between border-b px-4">
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center space-x-2" aria-label="Go to dashboard home">
            <Package className="h-6 w-6 text-primary" aria-hidden="true" />
            <span className="text-xl font-bold">ERP</span>
          </Link>
        )}
        {collapsed && (
          <Link href="/dashboard" className="flex items-center justify-center w-full" aria-label="Go to dashboard home">
            <Package className="h-6 w-6 text-primary" aria-hidden="true" />
          </Link>
        )}
      </div>

      <ScrollArea className="h-[calc(100vh-8rem)]">
        <nav className="space-y-1 p-2" aria-label="Main menu">
          {filteredItems.map((item) => (
            <SidebarNavItem
              key={item.href}
              item={item}
              collapsed={collapsed}
              isActive={pathname === item.href}
            />
          ))}
        </nav>
      </ScrollArea>

      {/* Theme toggle at bottom - Requirements: 21.10 */}
      <div className="absolute bottom-0 left-0 right-0 border-t bg-background p-2">
        <div className={cn('flex items-center', collapsed ? 'justify-center' : 'justify-between px-2')}>
          {!collapsed && <span className="text-sm text-muted-foreground">Theme</span>}
          <ThemeToggle />
        </div>
      </div>
    </aside>
  )
}

interface SidebarNavItemProps {
  item: SidebarItem
  collapsed: boolean
  isActive: boolean
}

function SidebarNavItem({ item, collapsed, isActive }: SidebarNavItemProps) {
  const Icon = item.icon

  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
        'hover:bg-accent hover:text-accent-foreground',
        isActive && 'bg-accent text-accent-foreground',
        collapsed && 'justify-center'
      )}
      title={collapsed ? item.label : undefined}
      aria-label={item.label}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
      {!collapsed && (
        <>
          <span className="flex-1">{item.label}</span>
          {item.badge !== undefined && item.badge > 0 && (
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
              aria-label={`${item.badge} notifications`}
            >
              {item.badge}
            </span>
          )}
        </>
      )}
    </Link>
  )
}

// Mobile Sidebar Component
interface MobileSidebarProps {
  items?: SidebarItem[]
  open: boolean
  isLoading?: boolean
  onOpenChange: (open: boolean) => void
}

export function MobileSidebar({ items = defaultItems, open, isLoading = false, onOpenChange }: MobileSidebarProps) {
  const pathname = usePathname()

  return (
    <>
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden touch-manipulation"
          onClick={() => onOpenChange(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        role="navigation"
        aria-label="Mobile navigation"
        className={cn(
          'fixed left-0 top-0 z-50 h-screen w-64 border-r bg-background transition-transform duration-300 lg:hidden',
          'touch-pan-y overscroll-contain',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-hidden={!open}
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          <Link href="/dashboard" className="flex items-center space-x-2" aria-label="Go to dashboard home">
            <Package className="h-6 w-6 text-primary" aria-hidden="true" />
            <span className="text-xl font-bold">ERP</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onOpenChange(false)}
            className="touch-manipulation"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>

        <ScrollArea className="h-[calc(100vh-12rem)]">
          {isLoading ? (
            <div className="space-y-2 p-2">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-10 w-full rounded bg-muted animate-pulse" />
              ))}
            </div>
          ) : (
            <nav className="space-y-1 p-2" aria-label="Mobile menu">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => onOpenChange(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    'hover:bg-accent hover:text-accent-foreground',
                    'active:scale-95 transition-transform touch-manipulation',
                    // Minimum touch target
                    'min-h-[44px]',
                    pathname === item.href && 'bg-accent text-accent-foreground'
                  )}
                  aria-label={item.label}
                  aria-current={pathname === item.href ? 'page' : undefined}
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
                      aria-label={`${item.badge} notifications`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              ))}
            </nav>
          )}
        </ScrollArea>

        {/* Theme toggle at bottom - Requirements: 21.10 */}
        <div className="absolute bottom-0 left-0 right-0 border-t bg-background p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Theme</span>
            <ThemeToggle />
          </div>
        </div>
      </aside>
    </>
  )
}
