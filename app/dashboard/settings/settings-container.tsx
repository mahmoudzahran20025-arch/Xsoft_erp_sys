import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { SettingsView } from './settings-view'

export async function SettingsContainer() {
    const user = await getCurrentUser()

    if (!user) {
        redirect('/sign-in')
    }

    // Only Admin users can access settings
    if (user.role !== 'Admin') {
        redirect('/unauthorized')
    }

    return <SettingsView user={user} />
}
