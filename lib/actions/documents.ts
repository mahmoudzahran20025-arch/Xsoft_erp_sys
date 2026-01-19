'use server'

import { db } from '@/lib/db'
import { documents, documentItems, inventoryMovements, notifications, users, branches } from '@/db/schema'
import { eq, and, desc, sql } from 'drizzle-orm'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import type { Document, NewDocument, DocumentItem, NewDocumentItem } from '@/db/schema'
import { createAuditLog } from './audit'

/**
 * Generate unique sequential document number for each document type
 * Format: {TYPE}-{YYYYMMDD}-{SEQUENCE}
 * Example: TRF-20260118-001, RET-20260118-001, WST-20260118-001
 * Requirements: 6.3
 */
async function generateDocumentNumber(documentType: 'transfer' | 'return' | 'waste'): Promise<string> {
  const prefix = documentType === 'transfer' ? 'TRF' : documentType === 'return' ? 'RET' : 'WST'
  const today = new Date()
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
  
  // Get the last document number for this type and date
  const lastDoc = await db
    .select({ document_number: documents.document_number })
    .from(documents)
    .where(
      and(
        eq(documents.document_type, documentType),
        sql`date(${documents.document_date} / 1000, 'unixepoch') = date('now')`
      )
    )
    .orderBy(desc(documents.document_number))
    .limit(1)
  
  let sequence = 1
  if (lastDoc.length > 0) {
    const lastNumber = lastDoc[0].document_number
    const lastSequence = parseInt(lastNumber.split('-')[2])
    sequence = lastSequence + 1
  }
  
  return `${prefix}-${dateStr}-${sequence.toString().padStart(3, '0')}`
}

/**
 * Create a new document
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
 */
export async function createDocument(data: {
  document_type: 'transfer' | 'return' | 'waste'
  document_date: Date
  branch_id: string
  destination_branch_id?: string | null
  notes?: string | null
  items: Array<{
    product_id: string
    quantity: number
    unit_price: number
    notes?: string | null
  }>
}): Promise<{ success: boolean; data?: Document; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Validate transfer documents require destination_branch_id
    if (data.document_type === 'transfer' && !data.destination_branch_id) {
      return { success: false, error: 'Transfer documents require a destination branch' }
    }

    // Generate document number
    const documentNumber = await generateDocumentNumber(data.document_type)

    // Calculate total amount
    const totalAmount = data.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0)

    // Create document
    const [document] = await db.insert(documents).values({
      document_type: data.document_type,
      document_number: documentNumber,
      document_date: data.document_date,
      branch_id: data.branch_id,
      destination_branch_id: data.destination_branch_id,
      status: 'draft',
      total_amount: totalAmount,
      notes: data.notes,
      created_by: userId,
    }).returning()

    // Create document items
    if (data.items.length > 0) {
      await db.insert(documentItems).values(
        data.items.map(item => ({
          document_id: document.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.quantity * item.unit_price,
          notes: item.notes,
        }))
      )
    }

    // Create audit log
    await createAuditLog(
      userId,
      'create',
      'document',
      document.id,
      {
        old_value: null,
        new_value: document,
      }
    )

    revalidatePath('/dashboard/documents')
    return { success: true, data: document }
  } catch (error) {
    console.error('Error creating document:', error)
    return { success: false, error: 'Failed to create document' }
  }
}

/**
 * Get document by ID with items
 * Requirements: 6.1
 */
export async function getDocumentById(id: string): Promise<{
  success: boolean
  data?: Document & { items: DocumentItem[] }
  error?: string
}> {
  try {
    const [document] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1)

    if (!document) {
      return { success: false, error: 'Document not found' }
    }

    const items = await db
      .select()
      .from(documentItems)
      .where(eq(documentItems.document_id, id))

    return { success: true, data: { ...document, items } }
  } catch (error) {
    console.error('Error fetching document:', error)
    return { success: false, error: 'Failed to fetch document' }
  }
}

/**
 * Get all documents with optional filters
 * Requirements: 6.1
 */
export async function getDocuments(filters?: {
  document_type?: 'transfer' | 'return' | 'waste'
  status?: 'draft' | 'pending' | 'approved' | 'posted' | 'locked'
  branch_id?: string
}): Promise<{ success: boolean; data?: Document[]; error?: string }> {
  try {
    let query = db.select().from(documents)

    if (filters?.document_type) {
      query = query.where(eq(documents.document_type, filters.document_type)) as any
    }
    if (filters?.status) {
      query = query.where(eq(documents.status, filters.status)) as any
    }
    if (filters?.branch_id) {
      query = query.where(eq(documents.branch_id, filters.branch_id)) as any
    }

    const result = await query.orderBy(desc(documents.created_at))

    return { success: true, data: result }
  } catch (error) {
    console.error('Error fetching documents:', error)
    return { success: false, error: 'Failed to fetch documents' }
  }
}

/**
 * Update document (only allowed in draft status)
 * Requirements: 6.6, 6.7
 */
export async function updateDocument(
  id: string,
  data: {
    document_date?: Date
    destination_branch_id?: string | null
    notes?: string | null
    items?: Array<{
      product_id: string
      quantity: number
      unit_price: number
      notes?: string | null
    }>
  }
): Promise<{ success: boolean; data?: Document; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get current document
    const [currentDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1)

    if (!currentDoc) {
      return { success: false, error: 'Document not found' }
    }

    // Check if document is editable (only draft status)
    if (currentDoc.status !== 'draft') {
      return { success: false, error: 'Only draft documents can be edited' }
    }

    // Update document items if provided
    if (data.items) {
      // Delete existing items
      await db.delete(documentItems).where(eq(documentItems.document_id, id))

      // Insert new items
      if (data.items.length > 0) {
        await db.insert(documentItems).values(
          data.items.map(item => ({
            document_id: id,
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.quantity * item.unit_price,
            notes: item.notes,
          }))
        )
      }

      // Recalculate total amount
      const totalAmount = data.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0)
      data = { ...data, total_amount: totalAmount } as any
    }

    // Update document
    const [updatedDoc] = await db
      .update(documents)
      .set({
        document_date: data.document_date,
        destination_branch_id: data.destination_branch_id,
        notes: data.notes,
        total_amount: (data as any).total_amount,
        updated_at: new Date(),
      })
      .where(eq(documents.id, id))
      .returning()

    // Create audit log
    await createAuditLog(
      userId,
      'update',
      'document',
      id,
      {
        old_value: currentDoc,
        new_value: updatedDoc,
      }
    )

    revalidatePath('/dashboard/documents')
    return { success: true, data: updatedDoc }
  } catch (error) {
    console.error('Error updating document:', error)
    return { success: false, error: 'Failed to update document' }
  }
}

/**
 * Delete document (only allowed in draft status)
 * Requirements: 6.6
 */
export async function deleteDocument(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get current document
    const [currentDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1)

    if (!currentDoc) {
      return { success: false, error: 'Document not found' }
    }

    // Check if document is deletable (only draft status)
    if (currentDoc.status !== 'draft') {
      return { success: false, error: 'Only draft documents can be deleted' }
    }

    // Delete document items first
    await db.delete(documentItems).where(eq(documentItems.document_id, id))

    // Delete document
    await db.delete(documents).where(eq(documents.id, id))

    // Create audit log
    await createAuditLog(
      userId,
      'delete',
      'document',
      id,
      {
        old_value: currentDoc,
        new_value: null,
      }
    )

    revalidatePath('/dashboard/documents')
    return { success: true }
  } catch (error) {
    console.error('Error deleting document:', error)
    return { success: false, error: 'Failed to delete document' }
  }
}

/**
 * Change document status
 * Requirements: 6.4, 6.5
 */
export async function updateDocumentStatus(
  id: string,
  newStatus: 'draft' | 'pending' | 'approved' | 'posted' | 'locked'
): Promise<{ success: boolean; data?: Document; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get current document
    const [currentDoc] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1)

    if (!currentDoc) {
      return { success: false, error: 'Document not found' }
    }

    // Validate status transition
    const validTransitions: Record<string, string[]> = {
      draft: ['pending'],
      pending: ['approved', 'draft'],
      approved: ['posted'],
      posted: ['locked'],
      locked: [], // Cannot transition from locked
    }

    if (!validTransitions[currentDoc.status].includes(newStatus)) {
      return {
        success: false,
        error: `Cannot transition from ${currentDoc.status} to ${newStatus}`,
      }
    }

    // Update document
    const [updatedDoc] = await db
      .update(documents)
      .set({
        status: newStatus,
        updated_at: new Date(),
      })
      .where(eq(documents.id, id))
      .returning()

    // Create audit log
    await createAuditLog(
      userId,
      'update',
      'document',
      id,
      {
        old_value: { status: currentDoc.status },
        new_value: { status: newStatus },
      }
    )

    // Create approval required notification when document moves to pending (Requirement 11.7)
    if (newStatus === 'pending') {
      // Find branch managers to notify
      const managers = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.branch_id, currentDoc.branch_id),
            eq(users.role, 'Manager')
          )
        )
      
      // Get branch name for notification
      const [branch] = await db
        .select()
        .from(branches)
        .where(eq(branches.id, currentDoc.branch_id))
        .limit(1)
      
      const branchName = branch?.name || 'Unknown Branch'
      
      for (const manager of managers) {
        await db.insert(notifications).values({
          user_id: manager.id,
          notification_type: 'approval_required',
          title: 'Document Approval Required',
          message: `${currentDoc.document_type} document ${currentDoc.document_number} requires approval at ${branchName}`,
          related_entity_type: 'document',
          related_entity_id: id,
        })
      }
    }

    revalidatePath('/dashboard/documents')
    return { success: true, data: updatedDoc }
  } catch (error) {
    console.error('Error updating document status:', error)
    return { success: false, error: 'Failed to update document status' }
  }
}

/**
 * Validate sufficient stock for transfer documents
 * Requirements: 6.11
 */
async function validateTransferStock(
  branchId: string,
  items: Array<{ product_id: string; quantity: number }>
): Promise<{ success: boolean; error?: string }> {
  try {
    // Check stock for each item
    for (const item of items) {
      const [balance] = await db
        .select({
          current_balance: sql<number>`COALESCE(SUM(${inventoryMovements.quantity}), 0)`,
        })
        .from(inventoryMovements)
        .where(
          and(
            eq(inventoryMovements.product_id, item.product_id),
            eq(inventoryMovements.branch_id, branchId)
          )
        )

      const currentBalance = balance?.current_balance || 0

      if (currentBalance < item.quantity) {
        return {
          success: false,
          error: `Insufficient stock for product ${item.product_id}. Available: ${currentBalance}, Required: ${item.quantity}`,
        }
      }
    }

    return { success: true }
  } catch (error) {
    console.error('Error validating transfer stock:', error)
    return { success: false, error: 'Failed to validate stock' }
  }
}

/**
 * Post document - creates inventory movements
 * Requirements: 6.8, 6.10, 6.11
 */
export async function postDocument(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get document with items
    const [document] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1)

    if (!document) {
      return { success: false, error: 'Document not found' }
    }

    // Check if document is approved
    if (document.status !== 'approved') {
      return { success: false, error: 'Only approved documents can be posted' }
    }

    // Get document items
    const items = await db
      .select()
      .from(documentItems)
      .where(eq(documentItems.document_id, id))

    if (items.length === 0) {
      return { success: false, error: 'Document has no items' }
    }

    // Validate stock for transfer documents
    if (document.document_type === 'transfer') {
      const validation = await validateTransferStock(
        document.branch_id,
        items.map(item => ({ product_id: item.product_id, quantity: item.quantity }))
      )
      if (!validation.success) {
        return validation
      }
    }

    // Create inventory movements based on document type
    const movements: Array<{
      product_id: string
      branch_id: string
      movement_type: 'transfer_in' | 'transfer_out' | 'return' | 'waste'
      quantity: number
      reference_type: string
      reference_id: string
      created_by: string
      notes: string | null
    }> = []

    if (document.document_type === 'transfer') {
      // Transfer documents create dual movements
      // Transfer out from source branch (negative quantity)
      items.forEach(item => {
        movements.push({
          product_id: item.product_id,
          branch_id: document.branch_id,
          movement_type: 'transfer_out',
          quantity: -item.quantity, // Negative for decrease
          reference_type: 'document',
          reference_id: document.id,
          created_by: userId,
          notes: item.notes,
        })
      })

      // Transfer in to destination branch (positive quantity)
      if (document.destination_branch_id) {
        items.forEach(item => {
          movements.push({
            product_id: item.product_id,
            branch_id: document.destination_branch_id!,
            movement_type: 'transfer_in',
            quantity: item.quantity, // Positive for increase
            reference_type: 'document',
            reference_id: document.id,
            created_by: userId,
            notes: item.notes,
          })
        })
      }
    } else if (document.document_type === 'return') {
      // Return documents increase inventory (positive quantity)
      items.forEach(item => {
        movements.push({
          product_id: item.product_id,
          branch_id: document.branch_id,
          movement_type: 'return',
          quantity: item.quantity, // Positive for increase
          reference_type: 'document',
          reference_id: document.id,
          created_by: userId,
          notes: item.notes,
        })
      })
    } else if (document.document_type === 'waste') {
      // Waste documents decrease inventory (negative quantity)
      items.forEach(item => {
        movements.push({
          product_id: item.product_id,
          branch_id: document.branch_id,
          movement_type: 'waste',
          quantity: -item.quantity, // Negative for decrease
          reference_type: 'document',
          reference_id: document.id,
          created_by: userId,
          notes: item.notes,
        })
      })
    }

    // Insert all movements
    await db.insert(inventoryMovements).values(movements)

    // Update document status to posted
    const [updatedDoc] = await db
      .update(documents)
      .set({
        status: 'posted',
        posted_at: new Date(),
        updated_at: new Date(),
      })
      .where(eq(documents.id, id))
      .returning()

    // Create audit log
    await createAuditLog(
      userId,
      'post',
      'document',
      id,
      {
        old_value: { status: document.status },
        new_value: { status: 'posted', movements_created: movements.length },
      }
    )

    revalidatePath('/dashboard/documents')
    revalidatePath('/dashboard/inventory')
    return { success: true }
  } catch (error) {
    console.error('Error posting document:', error)
    return { success: false, error: 'Failed to post document' }
  }
}

/**
 * Approve document - updates status and creates audit trail and notifications
 * Requirements: 6.12
 */
export async function approveDocument(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get document
    const [document] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1)

    if (!document) {
      return { success: false, error: 'Document not found' }
    }

    // Check if document is pending approval
    if (document.status !== 'pending') {
      return { success: false, error: 'Only pending documents can be approved' }
    }

    // Update document status to approved
    const [updatedDoc] = await db
      .update(documents)
      .set({
        status: 'approved',
        approved_by: userId,
        approved_at: new Date(),
        updated_at: new Date(),
      })
      .where(eq(documents.id, id))
      .returning()

    // Create audit log
    await createAuditLog(
      userId,
      'approve',
      'document',
      id,
      {
        old_value: { status: document.status, approved_by: null },
        new_value: { status: 'approved', approved_by: userId, approved_at: new Date() },
      }
    )

    // Create notification for document creator
    await db.insert(notifications).values({
      user_id: document.created_by,
      notification_type: 'approval_required',
      title: 'Document Approved',
      message: `Your ${document.document_type} document ${document.document_number} has been approved`,
      related_entity_type: 'document',
      related_entity_id: id,
    })

    revalidatePath('/dashboard/documents')
    return { success: true }
  } catch (error) {
    console.error('Error approving document:', error)
    return { success: false, error: 'Failed to approve document' }
  }
}

/**
 * Reject document - returns to draft status
 * Requirements: 6.12
 */
export async function rejectDocument(
  id: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get document
    const [document] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1)

    if (!document) {
      return { success: false, error: 'Document not found' }
    }

    // Check if document is pending approval
    if (document.status !== 'pending') {
      return { success: false, error: 'Only pending documents can be rejected' }
    }

    // Update document status back to draft
    const [updatedDoc] = await db
      .update(documents)
      .set({
        status: 'draft',
        notes: document.notes ? `${document.notes}\n\nRejection reason: ${reason}` : `Rejection reason: ${reason}`,
        updated_at: new Date(),
      })
      .where(eq(documents.id, id))
      .returning()

    // Create audit log
    await createAuditLog(
      userId,
      'update',
      'document',
      id,
      {
        old_value: { status: document.status },
        new_value: { status: 'draft', rejection_reason: reason },
      }
    )

    // Create notification for document creator
    await db.insert(notifications).values({
      user_id: document.created_by,
      notification_type: 'approval_required',
      title: 'Document Rejected',
      message: `Your ${document.document_type} document ${document.document_number} has been rejected. Reason: ${reason}`,
      related_entity_type: 'document',
      related_entity_id: id,
    })

    revalidatePath('/dashboard/documents')
    return { success: true }
  } catch (error) {
    console.error('Error rejecting document:', error)
    return { success: false, error: 'Failed to reject document' }
  }
}
