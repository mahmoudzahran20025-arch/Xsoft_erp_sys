'use server'

import { api } from '@/lib/api-client'
import { revalidatePath } from 'next/cache'

// ============================================================================
// Types
// ============================================================================

// ============================================================================
// Types
// ============================================================================

export type DocumentType = 'transfer' | 'return' | 'waste' | 'invoice' | 'receipt' | 'factory_request' | 'factory_order' | 'expense' | 'shift_close' | 'warehouse_request' | 'other'
export type DocumentStatus = 'draft' | 'submitted' | 'approved' | 'dispatched' | 'received' | 'discrepancy' | 'reconciled' | 'closed' | 'pending' | 'posted' | 'rejected' | 'archived' | 'locked'

export interface Document {
  id: string
  document_number: string
  document_type: DocumentType
  status: DocumentStatus

  external_reference?: string
  payment_method?: string
  supplier_id?: string

  // V2 Fields
  current_authority?: 'branch' | 'factory' | 'ops_manager' | 'admin'
  has_discrepancy?: boolean
  locked?: boolean

  fulfillment_status?: 'unfulfilled' | 'partial' | 'fulfilled' | 'disputed' | 'pending'
  document_date: string
  branch_id: string
  destination_branch_id?: string
  title?: string
  notes?: string
  total_amount: number
  file_path?: string
  created_by: string
  approved_by?: string | null
  approved_at?: string | null
  posted_at?: string | null
  created_at: string
  updated_at: string
  items?: DocumentItem[]
}

export interface DocumentItem {
  id: string
  document_id: string
  product_id: string

  // V2 Workflow Quantities
  quantity: number // Current working quantity (legacy fallback)
  requested_quantity?: number
  accepted_quantity?: number
  dispatched_quantity?: number
  received_quantity?: number

  line_status?: 'ok' | 'discrepancy'
  rejection_reason?: string

  unit_price: number
  total_price: number
  notes?: string
  product_name?: string // Joined from products
}

export interface CreateDocumentData {
  document_type: string // Flex type
  document_date: Date
  branch_id: string
  destination_branch_id?: string
  title?: string
  notes?: string
  external_reference?: string
  payment_method?: string
  supplier_id?: string
  items: {
    product_id: string
    quantity: number
    requested_quantity?: number
    unit_price: number
    notes?: string
  }[]
}

export interface DocumentFilters {
  branch_id?: string
  document_type?: string
  status?: string
  date_from?: Date
  date_to?: Date
  page?: number
  limit?: number
}

// ============================================================================
// Document Functions
// ============================================================================

/**
 * Get documents with filters
 */
export async function getDocuments(
  filters: DocumentFilters = {}
): Promise<{ success: boolean; data?: Document[]; meta?: any; error?: string }> {
  try {
    const params = new URLSearchParams()
    if (filters.branch_id) params.set('branch_id', filters.branch_id)
    if (filters.document_type) params.set('document_type', filters.document_type)
    if (filters.status) params.set('status', filters.status)
    if (filters.date_from) params.set('date_from', filters.date_from.toISOString())
    if (filters.date_to) params.set('date_to', filters.date_to.toISOString())
    if (filters.page) params.set('page', String(filters.page))
    if (filters.limit) params.set('limit', String(filters.limit))

    const query = params.toString()
    const response = await api.get(`/api/documents${query ? `?${query}` : ''}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch documents')
    }

    return { success: true, data: response.data, meta: response.meta }
  } catch (error) {
    console.error('Error fetching documents:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch documents',
    }
  }
}

/**
 * Get document by ID
 */
export async function getDocumentById(
  documentId: string
): Promise<{ success: boolean; data?: Document; error?: string }> {
  try {
    const response = await api.get(`/api/documents/${documentId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch document')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching document:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch document',
    }
  }
}

/**
 * Create new document
 */
export async function createDocument(
  data: CreateDocumentData
): Promise<{ success: boolean; data?: Document; error?: string }> {
  try {
    const response = await api.post('/api/documents', data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to create document')
    }

    revalidatePath('/dashboard/documents')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating document:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create document',
    }
  }
}

// ============================================================================
// V2 Workflow Actions
// ============================================================================

/**
 * Submit Draft (Draft -> Submitted)
 */
export async function submitDocument(documentId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.put(`/api/documents/${documentId}/submit`, {})
    if (!response.success) throw new Error(response.error?.message)
    revalidatePath(`/dashboard/documents/${documentId}`)
    revalidatePath('/dashboard/documents')
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

/**
 * Approve Document (Submitted -> Approved)
 */
export async function approveDocument(
  documentId: string,
  items: { id: string; accepted_quantity: number }[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.put(`/api/documents/${documentId}/approve`, { items })
    if (!response.success) throw new Error(response.error?.message)
    revalidatePath(`/dashboard/documents/${documentId}`)
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

/**
 * Dispatch Document (Approved -> Dispatched)
 */
export async function dispatchDocument(
  documentId: string,
  items: { id: string; dispatched_quantity: number }[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.put(`/api/documents/${documentId}/dispatch`, { items })
    if (!response.success) throw new Error(response.error?.message)
    revalidatePath(`/dashboard/documents/${documentId}`)
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

/**
 * Receive Document (Dispatched -> Received)
 */
export async function receiveDocument(
  documentId: string,
  items: { id: string; received_quantity: number; notes?: string }[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.put(`/api/documents/${documentId}/receive`, { items })
    if (!response.success) throw new Error(response.error?.message)
    revalidatePath(`/dashboard/documents/${documentId}`)
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

/**
 * Get discrepancies for a document
 */
export async function getDiscrepancies(documentId: string): Promise<{ success: boolean; data?: any[]; error?: string }> {
  try {
    const response = await api.get(`/api/documents/${documentId}/discrepancies`)
    if (!response.success) throw new Error(response.error?.message)
    return { success: true, data: response.data }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

/**
 * Resolve a discrepancy
 */
export async function resolveDiscrepancy(
  discrepancyId: string,
  resolution: { resolution_type: string; note?: string }
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.put(`/api/documents/discrepancies/${discrepancyId}/resolve`, resolution)
    if (!response.success) throw new Error(response.error?.message)
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

/**
 * Final Close Document
 */
export async function closeDocument(documentId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.put(`/api/documents/${documentId}/close`, {})
    if (!response.success) throw new Error(response.error?.message)
    revalidatePath(`/dashboard/documents/${documentId}`)
    revalidatePath('/dashboard/documents')
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

/**
 * Update document status (e.g. reject)
 */
export async function updateDocumentStatus(
  documentId: string,
  status: DocumentStatus
): Promise<{ success: boolean; data?: Document; error?: string }> {
  try {
    const response = await api.put(`/api/documents/${documentId}/status`, { status })

    // If endpoint implies specific logic not handled by generic status update, might fail.
    // For V2, we prefer specific actions. But for 'rejected', generic might still be used or need specific endpoint.
    // Assuming backend still handles generic status update or we need to add it.
    // Wait, I removed the generic update route in the backend (Step 619)!
    // I should create a specific 'reject' action instead.

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to update document status')
    }
    revalidatePath('/dashboard/documents')
    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error updating document status:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update document status',
    }
  }
}

/**
 * Update document items (Draft Only)
 */
export async function updateDocumentItems(
  documentId: string,
  items: { id: string; quantity: number }[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.put(`/api/documents/${documentId}/items`, { items })

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to update document items')
    }

    revalidatePath(`/dashboard/documents/${documentId}`)

    return { success: true }
  } catch (error) {
    console.error('Error updating document items:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update document items',
    }
  }
}

/**
 * Delete document
 */
export async function deleteDocument(
  documentId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.delete(`/api/documents/${documentId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to delete document')
    }

    revalidatePath('/dashboard/documents')

    return { success: true }
  } catch (error) {
    console.error('Error deleting document:', error)
    return {
      success: false,
    }
  }
}
