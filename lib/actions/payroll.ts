'use server'

import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from "next/cache"

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787'

interface CreatePayrollTransactionParams {
    employee_id: string
    transaction_type: 'advance' | 'penalty' | 'bonus'
    amount: number
    notes: string
    branch_id: string
    transaction_date: Date
}

export async function createPayrollTransaction(data: CreatePayrollTransactionParams) {
    try {
        const { getToken } = await auth()
        const token = await getToken()

        const response = await fetch(`${API_URL}/api/payroll/transactions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        })

        const result = (await response.json()) as { success: boolean, data?: any, error?: string }

        if (!result.success) {
            return { success: false, error: result.error || 'Failed to create transaction' }
        }

        revalidatePath('/dashboard/financials')
        revalidatePath('/dashboard/shifts')

        return { success: true, data: result.data }
    } catch (error) {
        console.error('Create Payroll Transaction Error:', error)
        return { success: false, error: 'Network error occurred' }
    }
}
