'use server'

import { api } from '@/lib/api-client'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

// ============================================================================
// Types
// ============================================================================

export interface SystemSetting {
  id: string
  key: string
  value: string
  description?: string
  category: string
  data_type: 'string' | 'number' | 'boolean' | 'json'
  editable: boolean
  created_at: string
  updated_at: string
}

export interface CreateSettingData {
  key: string
  value: string
  description?: string
  category: string
  data_type: 'string' | 'number' | 'boolean' | 'json'
  editable?: boolean
}

export interface UpdateSettingData {
  value: string
  description?: string
  data_type?: 'string' | 'number' | 'boolean' | 'json'
  editable?: boolean
}

// ============================================================================
// Validation Schemas
// ============================================================================

const settingSchema = z.object({
  key: z.string().min(1, 'Setting key is required'),
  value: z.string().min(1, 'Setting value is required'),
  description: z.string().optional(),
  category: z.string().min(1, 'Category is required'),
  data_type: z.enum(['string', 'number', 'boolean', 'json']),
  editable: z.boolean().optional(),
})

// ============================================================================
// Settings Functions
// ============================================================================

/**
 * Get all system settings
 */
export async function getSettings(
  category?: string
): Promise<{ success: boolean; data?: SystemSetting[]; error?: string }> {
  try {
    const response = await api.get(`/api/settings${category ? `?category=${category}` : ''}`)

    if (!response.success) {
      throw new Error(response.error || 'Failed to fetch settings')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching settings:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch settings',
    }
  }
}

/**
 * Get setting by key
 */
export async function getSettingByKey(
  key: string
): Promise<{ success: boolean; data?: SystemSetting; error?: string }> {
  try {
    const response = await api.get(`/api/settings/${key}`)

    if (!response.success) {
      throw new Error(response.error || 'Failed to fetch setting')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching setting:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch setting',
    }
  }
}

/**
 * Create or update system setting
 */
export async function upsertSetting(
  data: CreateSettingData
): Promise<{ success: boolean; data?: SystemSetting; error?: string }> {
  try {
    const validatedData = settingSchema.parse(data)

    const response = await api.post('/api/settings', validatedData)

    if (!response.success) {
      throw new Error(response.error || 'Failed to save setting')
    }

    revalidatePath('/dashboard/settings')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error saving setting:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to save setting',
    }
  }
}

/**
 * Delete setting
 */
export async function deleteSetting(
  key: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.delete(`/api/settings/${key}`)

    if (!response.success) {
      throw new Error(response.error || 'Failed to delete setting')
    }

    revalidatePath('/dashboard/settings')

    return { success: true }
  } catch (error) {
    console.error('Error deleting setting:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete setting',
    }
  }
}

/**
 * Export all settings to JSON
 */
export async function exportSettings(): Promise<{ success: boolean; data?: string; error?: string }> {
  try {
    const { success, data: settings } = await getSettings()
    
    if (!success || !settings) {
      throw new Error('Failed to fetch settings for export')
    }

    const exportData = JSON.stringify(settings, null, 2)
    
    return { success: true, data: exportData }
  } catch (error) {
    console.error('Error exporting settings:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export settings',
    }
  }
}

/**
 * Import settings from JSON
 */
export async function importSettings(
  jsonData: string
): Promise<{ success: boolean; imported?: number; error?: string }> {
  try {
    const settings = JSON.parse(jsonData)
    
    if (!Array.isArray(settings)) {
      throw new Error('Invalid settings format: expected array')
    }

    let importedCount = 0
    
    for (const setting of settings) {
      const result = await upsertSetting({
        key: setting.key,
        value: setting.value,
        description: setting.description,
        category: setting.category,
        data_type: setting.data_type,
        editable: setting.editable
      })
      
      if (result.success) {
        importedCount++
      }
    }

    revalidatePath('/dashboard/settings')

    return { success: true, imported: importedCount }
  } catch (error) {
    console.error('Error importing settings:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to import settings',
    }
  }
}

/**
 * Get settings by category
 */
export async function getSettingsByCategory(
  category: string
): Promise<{ success: boolean; data?: SystemSetting[]; error?: string }> {
  try {
    const response = await api.get(`/api/settings?category=${category}`)

    if (!response.success) {
      throw new Error(response.error || 'Failed to fetch settings by category')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching settings by category:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch settings by category',
    }
  }
}

/**
 * Update multiple settings
 */
export async function updateMultipleSettings(
  settings: { key: string; value: string }[]
): Promise<{ success: boolean; updated?: number; error?: string }> {
  try {
    let updatedCount = 0
    
    for (const setting of settings) {
      const result = await upsertSetting({
        key: setting.key,
        value: setting.value,
        category: 'general',
        data_type: 'string',
        editable: true
      })
      
      if (result.success) {
        updatedCount++
      }
    }

    revalidatePath('/dashboard/settings')

    return { success: true, updated: updatedCount }
  } catch (error) {
    console.error('Error updating multiple settings:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update multiple settings',
    }
  }
}

/**
 * Initialize default settings
 */
export async function initializeDefaultSettings(): Promise<{ success: boolean; error?: string }> {
  try {
    const defaultSettings = [
      { key: 'company_name', value: 'Soft Cream ERP', category: 'general', data_type: 'string', editable: true },
      { key: 'default_currency', value: 'USD', category: 'general', data_type: 'string', editable: true },
      { key: 'business_hours', value: '09:00-18:00', category: 'operations', data_type: 'string', editable: true },
    ]

    for (const setting of defaultSettings) {
      await upsertSetting(setting)
    }

    revalidatePath('/dashboard/settings')

    return { success: true }
  } catch (error) {
    console.error('Error initializing default settings:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to initialize default settings',
    }
  }
}

/**
 * Reset setting to default value
 */
export async function resetSettingToDefault(
  key: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const defaultValues: Record<string, string> = {
      'company_name': 'Soft Cream ERP',
      'default_currency': 'USD',
      'business_hours': '09:00-18:00',
    }

    const defaultValue = defaultValues[key]
    if (!defaultValue) {
      return { success: false, error: 'No default value found for setting' }
    }

    const result = await upsertSetting({
      key,
      value: defaultValue,
      category: 'general',
      data_type: 'string',
      editable: true
    })

    if (!result.success) {
      return { success: false, error: result.error }
    }

    revalidatePath('/dashboard/settings')

    return { success: true }
  } catch (error) {
    console.error('Error resetting setting to default:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to reset setting to default',
    }
  }
}
