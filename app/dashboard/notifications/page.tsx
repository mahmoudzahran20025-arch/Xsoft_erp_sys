import { Metadata } from 'next'
import { NotificationsView } from './notifications-view'

export const metadata: Metadata = {
  title: 'Notifications | Inventory ERP',
  description: 'View and manage your notifications',
}

export default function NotificationsPage() {
  return <NotificationsView />
}
