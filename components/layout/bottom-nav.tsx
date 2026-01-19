'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LucideIcon, LayoutDashboard, Package, ShoppingCart, CheckSquare, Menu } from 'lucide-react'
import { cn } from '@/lib/utils'

interface BottomNavItem {
  label: string
  icon: LucideIcon
  href: string
}

const navItems: BottomNavItem[] = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    href: '/dashboard',
  },
  {
    label: 'Inventory',
    icon: Package,
    href: '/dashboard/inventory',
  },
  {
    label: 'Sales',
    icon: ShoppingCart,
    href: '/dashboard/sales',
  },
  {
    label: 'Tasks',
    icon: CheckSquare,
    href: '/dashboard/tasks',
  },
  {
    label: 'More',
    icon: Menu,
    href: '/menu',
  },
]

interface BottomNavProps {
  items?: BottomNavItem[]
  onMoreClick?: () => void
}

export function BottomNav({ items = navItems, onMoreClick }: BottomNavProps) {
  const pathname = usePathname()

  return (
    <nav 
      className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background lg:hidden safe-area-inset-bottom"
      role="navigation"
      aria-label="Bottom navigation"
    >
      <div className="flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          const isMore = item.href === '/menu'

          if (isMore && onMoreClick) {
            return (
              <button
                key={item.href}
                onClick={onMoreClick}
                className={cn(
                  'flex min-w-0 flex-1 flex-col items-center gap-1 py-3 text-xs font-medium transition-colors',
                  'hover:text-primary active:scale-95 transition-transform',
                  // Minimum touch target size 44x44px
                  'min-h-[44px]',
                  isActive ? 'text-primary' : 'text-muted-foreground'
                )}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="h-6 w-6" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            )
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex min-w-0 flex-1 flex-col items-center gap-1 py-3 text-xs font-medium transition-colors',
                'hover:text-primary active:scale-95 transition-transform',
                // Minimum touch target size 44x44px
                'min-h-[44px]',
                isActive ? 'text-primary' : 'text-muted-foreground'
              )}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="h-6 w-6" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
