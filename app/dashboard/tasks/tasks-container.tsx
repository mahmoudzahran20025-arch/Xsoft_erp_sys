import { api } from '@/lib/api-client'
import { getCurrentUser } from '@/lib/auth'
import { TasksView } from './tasks-view'
import { redirect } from 'next/navigation'

async function getUsersAndBranches() {
    const [usersResponse, branchesResponse] = await Promise.all([
        api.get('/api/users'),
        api.get('/api/branches'),
    ])

    const users = (usersResponse as any).data || []
    const branches = (branchesResponse as any).data || []

    return {
        users: users.map((u: any) => ({ id: u.id, full_name: u.full_name })),
        branches: branches.map((b: any) => ({ id: b.id, name: b.name })),
    }
}

export async function TasksContainer() {
    const user = await getCurrentUser()
    if (!user) {
        redirect('/sign-in')
    }

    const { users: allUsers, branches: allBranches } = await getUsersAndBranches()

    return (
        <TasksView
            user={user}
            initialUsers={allUsers}
            initialBranches={allBranches}
        />
    )
}
