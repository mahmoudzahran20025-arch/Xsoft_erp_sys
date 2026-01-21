import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { AttendanceView } from './attendance-view'

export async function AttendanceContainer() {
    const user = await getCurrentUser()

    if (!user) {
        redirect('/sign-in')
    }

    return <AttendanceView user={user} />
}
