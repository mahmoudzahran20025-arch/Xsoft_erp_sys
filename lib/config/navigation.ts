
import {
    LayoutDashboard,
    Package,
    FileText,
    ShoppingCart,
    Wallet,
    Users,
    CheckSquare,
    Bell,
    Settings,
    CreditCard,
    Shield,
    BarChart3,
    Store,
    Tags,
    type LucideIcon
} from 'lucide-react'
import { PERMISSIONS } from '@/shared/auth/permissions'

export interface SidebarItem {
    label: string
    icon: LucideIcon
    href: string
    badge?: number
    children?: SidebarItem[]
    permissions?: string[] // If any matches, show item
}

export const NAV_ITEMS: SidebarItem[] = [
    {
        label: 'Dashboard',
        icon: LayoutDashboard,
        href: '/dashboard',
        // No permissions = public/authenticated only
    },
    {
        label: 'Users',
        icon: Users,
        href: '/dashboard/users',
        permissions: [PERMISSIONS.USERS_READ]
    },
    {
        label: 'Branches',
        icon: Store,
        href: '/dashboard/branches',
        permissions: [PERMISSIONS.BRANCHES_READ]
    },
    {
        label: 'POS',
        icon: CreditCard,
        href: '/dashboard/pos',
        permissions: [PERMISSIONS.SALES_CREATE]
    },
    {
        label: 'Inventory',
        icon: Package,
        href: '/dashboard/inventory',
        permissions: [PERMISSIONS.INVENTORY_READ]
    },
    {
        label: 'Categories',
        icon: Tags,
        href: '/dashboard/categories',
        permissions: [PERMISSIONS.CATEGORIES_READ]
    },
    {
        label: 'Documents',
        icon: FileText,
        href: '/dashboard/documents',
        permissions: [PERMISSIONS.DOCUMENTS_READ]
    },
    {
        label: 'Sales',
        icon: ShoppingCart,
        href: '/dashboard/sales',
        permissions: [PERMISSIONS.SALES_READ]
    },
    {
        label: 'Cash Shifts',
        icon: Wallet,
        href: '/dashboard/shifts',
        permissions: [PERMISSIONS.SHIFTS_READ]
    },
    {
        label: 'Reports',
        icon: BarChart3,
        href: '/dashboard/reports',
        permissions: [PERMISSIONS.REPORTS_READ]
    },
    {
        label: 'Attendance',
        icon: Users,
        href: '/dashboard/attendance',
        permissions: [PERMISSIONS.ATTENDANCE_READ]
    },
    {
        label: 'Tasks',
        icon: CheckSquare,
        href: '/dashboard/tasks',
        permissions: [PERMISSIONS.TASKS_READ]
    },
    {
        label: 'Notifications',
        icon: Bell,
        href: '/dashboard/notifications',
        permissions: [PERMISSIONS.NOTIFICATIONS_READ]
    },
    {
        label: 'Audit Trail',
        icon: Shield,
        href: '/dashboard/audit',
        permissions: [PERMISSIONS.AUDIT_READ]
    },
    {
        label: 'Settings',
        icon: Settings,
        href: '/dashboard/settings',
        permissions: [PERMISSIONS.SETTINGS_READ]
    },
]

/**
 * Filter navigation items based on user permissions
 */
export function getFilteredNavItems(userPermissions: string[]): SidebarItem[] {
    return NAV_ITEMS.filter(item => {
        // If no permission requirements, show it
        if (!item.permissions || item.permissions.length === 0) {
            return true
        }

        // Check if user has ANY of the required permissions for this item
        // (Usually just one is listed, but if multiple, ANY is enough to see the link?)
        // Actually, usually it matches one. Let's assume OR logic if multiple are listed, 
        // or standard "hasPermission" check.
        return item.permissions.some(permission => userPermissions.includes(permission))
    })
}
