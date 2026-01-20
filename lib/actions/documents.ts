'use server'

import { api } from '@/lib/api-client'
import { revalidatePath } from 'next/cache'

// ============================================================================
// Types
// ============================================================================

export interface Document {
  id: string
  title: string
  description?: string
  type: 'invoice' | 'receipt' | 'report' | 'contract' | 'other'
  file_url?: string
  file_name?: string
  file_size?: number
  branch_id: string
  created_by: string
  created_at: string
  updated_at: string
}

export interface DocumentItem {
  id: string
  document_id: string
  product_id?: string
  quantity?: number
  unit_price?: number
  total_price?: number
  description?: string
}

export interface CreateDocumentData {
  title: string
  description?: string
  type: 'invoice' | 'receipt' | 'report' | 'contract' | 'other'
  file_url?: string
  file_name?: string
  file_size?: number
  branch_id?: string
}

export interface DocumentFilters {
  branch_id?: string
  type?: 'invoice' | 'receipt' | 'report' | 'contract' | 'other'
  date_from?: Date
  date_to?: Date
  created_by?: string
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
): Promise<{ success: boolean; data?: Document[]; error?: string }> {
  try {
    const response = await api.post('/api/documents', { filters })

    if (!response.success) {
      throw new Error(response.error || 'Failed to fetch documents')
    }

    return { success: true, data: response.data }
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
      throw new Error(response.error || 'Failed to fetch document')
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
      throw new Error(response.error || 'Failed to create document')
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

/**
 * Update document
 */
export async function updateDocument(
  documentId: string,
  data: Partial<CreateDocumentData>
): Promise<{ success: boolean; data?: Document; error?: string }> {
  try {
    const response = await api.put(`/api/documents/${documentId}`, data)

    if (!response.success) {
      throw new Error(response.error || 'Failed to update document')
    }

    revalidatePath('/dashboard/documents')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error updating document:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update document',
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
      throw new Error(response.error || 'Failed to delete document')
    }

    revalidatePath('/dashboard/documents')

    return { success: true }
  } catch (error) {
    console.error('Error deleting document:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete document',
    }
  }
}
