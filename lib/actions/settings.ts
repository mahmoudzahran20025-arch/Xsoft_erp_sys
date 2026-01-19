'use server'

import { db } from '@/lib/db'
import { systemSettings } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { auth } from '@clerk/nextjs/server'
import { createAuditLog } from './audit'
import { z } from 'zod'

/**
 * System Settings Actions
 * Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8, 16.9, 16.10
 */

// Validation schemas for settings
const settingTypeSchema = z.enum(['string', 'number', 'boolean', 'json'])

const settingSchema = z.object({
  setting_key: z.string().min(1, 'Setting key is required'),
  setting_value: z.string().min(1, 'Setting value is required'),
  setting_type: settingTypeSchema,
})

// Default settings values
// Requirements: 16.3, 16.4, 16.5, 16.10
const DEFAULT_SETTINGS = {
  // Variance thresholds (Requirement 16.3)
  variance_warning_threshold: { value: '2', type: 'number' as const },
  variance_critical_threshold: { value: '5', type: 'number' as const },
  
  // Reorder point defaults (Requirement 16.4)
  default_reorder_point: { value: '10', type: 'number' as const },
  
  // Shift variance tolerance (Requirement 16.5)
  shift_variance_tolerance: { value: '10', type: 'number' as const },
  
  // Additional system settings
  low_stock_notification_enabled: { value: 'true', type: 'boolean' as const },
  variance_alert_notification_enabled: { value: 'true', type: 'boolean' as const },
  auto_approve_small_variances: { value: 'false', type: 'boolean' as const },
  currency_symbol: { value: 'SAR', type: 'string' as const },
  date_format: { value: 'dd/MM/yyyy', type: 'string' as const },
  business_hours: { value: '{"open":"08:00","close":"22:00"}', type: 'json' as const },
}

/**
 * Initialize default settings
 * Requirements: 16.10
 * 
 * This function ensures all default settings exist in the database.
 * Should be called during system initialization.
 */
export async function initializeDefaultSettings() {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    // Check which settings already exist
    const existingSettings = await db.select().from(systemSettings)
    const existingKeys = new Set(existingSettings.map(s => s.setting_key))

    // Insert missing default settings
    for (const [key, config] of Object.entries(DEFAULT_SETTINGS)) {
      if (!existingKeys.has(key)) {
        await db.insert(systemSettings).values({
          setting_key: key,
          setting_value: config.value,
          setting_type: config.type,
          updated_by: userId,
        })
      }
    }

    return { success: true, message: 'Default settings initialized' }
  } catch (error) {
    console.error('Failed to initialize default settings:', error)
    throw new Error('Failed to initialize default settings')
  }
}

/**
 * Get all system settings
 * Requirements: 16.1, 16.2
 * 
 * Returns all system settings with their keys, values, and types.
 */
export async function getAllSettings() {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    // Requirement 16.1: Store system settings with setting_key, setting_value, and setting_type
    const settings = await db
      .select()
      .from(systemSettings)
      .orderBy(systemSettings.setting_key)

    return { success: true, data: settings }
  } catch (error) {
    console.error('Failed to get settings:', error)
    return { success: false, error: 'Failed to get settings' }
  }
}

/**
 * Get a specific setting by key
 * Requirements: 16.1, 16.2
 * 
 * @param key - The setting key to retrieve
 */
export async function getSetting(key: string) {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    const setting = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.setting_key, key))
      .limit(1)

    if (setting.length === 0) {
      // Return default value if exists
      const defaultSetting = DEFAULT_SETTINGS[key as keyof typeof DEFAULT_SETTINGS]
      if (defaultSetting) {
        return {
          success: true,
          data: {
            setting_key: key,
            setting_value: defaultSetting.value,
            setting_type: defaultSetting.type,
          },
        }
      }
      return { success: false, error: 'Setting not found' }
    }

    return { success: true, data: setting[0] }
  } catch (error) {
    console.error('Failed to get setting:', error)
    return { success: false, error: 'Failed to get setting' }
  }
}

/**
 * Get parsed setting value with type conversion
 * Requirements: 16.2, 16.7
 * 
 * @param key - The setting key to retrieve
 * @returns The parsed value according to its type
 */
export async function getSettingValue(key: string): Promise<string | number | boolean | object | null> {
  try {
    const result = await getSetting(key)
    if (!result.success || !result.data) {
      return null
    }

    const { setting_value, setting_type } = result.data

    // Requirement 16.2: Support setting types: string, number, boolean, and json
    switch (setting_type) {
      case 'number':
        return parseFloat(setting_value)
      case 'boolean':
        return setting_value === 'true'
      case 'json':
        try {
          return JSON.parse(setting_value)
        } catch {
          return null
        }
      case 'string':
      default:
        return setting_value
    }
  } catch (error) {
    console.error('Failed to get setting value:', error)
    return null
  }
}

/**
 * Update a system setting
 * Requirements: 16.6, 16.7, 16.8, 16.9
 * 
 * @param key - The setting key to update
 * @param value - The new value (as string)
 * @param type - The setting type
 */
export async function updateSetting(
  key: string,
  value: string,
  type: 'string' | 'number' | 'boolean' | 'json'
) {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    // Requirement 16.7: Validate the new value against setting_type
    const validation = validateSettingValue(value, type)
    if (!validation.valid) {
      return { success: false, error: validation.error }
    }

    // Get old value for audit trail
    const oldSetting = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.setting_key, key))
      .limit(1)

    const oldValue = oldSetting.length > 0 ? oldSetting[0].setting_value : null

    // Requirement 16.6: Allow administrators to update system settings
    if (oldSetting.length > 0) {
      // Update existing setting
      await db
        .update(systemSettings)
        .set({
          setting_value: value,
          setting_type: type,
          updated_by: userId,
          updated_at: new Date(),
        })
        .where(eq(systemSettings.setting_key, key))
    } else {
      // Create new setting
      await db.insert(systemSettings).values({
        setting_key: key,
        setting_value: value,
        setting_type: type,
        updated_by: userId,
      })
    }

    // Requirement 16.9: Record who updated each setting and when
    // Create audit log for setting update
    await createAuditLog(
      userId,
      oldValue ? 'update' : 'create',
      'system_setting',
      key,
      {
        old_value: oldValue,
        new_value: value,
      }
    )

    // Requirement 16.8: Apply updated settings immediately without requiring system restart
    // Settings are read from database on each request, so changes are immediate

    return { success: true, message: 'Setting updated successfully' }
  } catch (error) {
    console.error('Failed to update setting:', error)
    return { success: false, error: 'Failed to update setting' }
  }
}

/**
 * Update multiple settings at once
 * Requirements: 16.6, 16.7, 16.8, 16.9
 * 
 * @param settings - Array of settings to update
 */
export async function updateMultipleSettings(
  settings: Array<{
    key: string
    value: string
    type: 'string' | 'number' | 'boolean' | 'json'
  }>
) {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    const results = []
    for (const setting of settings) {
      const result = await updateSetting(setting.key, setting.value, setting.type)
      results.push({ key: setting.key, ...result })
    }

    const allSuccess = results.every(r => r.success)
    return {
      success: allSuccess,
      results,
      message: allSuccess
        ? 'All settings updated successfully'
        : 'Some settings failed to update',
    }
  } catch (error) {
    console.error('Failed to update multiple settings:', error)
    return { success: false, error: 'Failed to update settings' }
  }
}

/**
 * Delete a system setting
 * Note: This should be used with caution. Most settings should be updated, not deleted.
 * 
 * @param key - The setting key to delete
 */
export async function deleteSetting(key: string) {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    // Prevent deletion of default settings
    if (key in DEFAULT_SETTINGS) {
      return {
        success: false,
        error: 'Cannot delete default system settings. Reset to default value instead.',
      }
    }

    // Get old value for audit trail
    const oldSetting = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.setting_key, key))
      .limit(1)

    if (oldSetting.length === 0) {
      return { success: false, error: 'Setting not found' }
    }

    await db.delete(systemSettings).where(eq(systemSettings.setting_key, key))

    // Create audit log
    await createAuditLog(userId, 'delete', 'system_setting', key, {
      old_value: oldSetting[0].setting_value,
      new_value: null,
    })

    return { success: true, message: 'Setting deleted successfully' }
  } catch (error) {
    console.error('Failed to delete setting:', error)
    return { success: false, error: 'Failed to delete setting' }
  }
}

/**
 * Reset a setting to its default value
 * Requirements: 16.10
 * 
 * @param key - The setting key to reset
 */
export async function resetSettingToDefault(key: string) {
  try {
    const defaultSetting = DEFAULT_SETTINGS[key as keyof typeof DEFAULT_SETTINGS]
    if (!defaultSetting) {
      return { success: false, error: 'No default value exists for this setting' }
    }

    return await updateSetting(key, defaultSetting.value, defaultSetting.type)
  } catch (error) {
    console.error('Failed to reset setting:', error)
    return { success: false, error: 'Failed to reset setting' }
  }
}

/**
 * Export all settings as JSON
 * 
 * @returns JSON string of all settings
 */
export async function exportSettings() {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    const settings = await db.select().from(systemSettings)

    const exportData = settings.reduce((acc, setting) => {
      acc[setting.setting_key] = {
        value: setting.setting_value,
        type: setting.setting_type,
      }
      return acc
    }, {} as Record<string, { value: string; type: string }>)

    return {
      success: true,
      data: JSON.stringify(exportData, null, 2),
    }
  } catch (error) {
    console.error('Failed to export settings:', error)
    return { success: false, error: 'Failed to export settings' }
  }
}

/**
 * Import settings from JSON
 * 
 * @param jsonData - JSON string containing settings
 */
export async function importSettings(jsonData: string) {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    const importData = JSON.parse(jsonData) as Record<
      string,
      { value: string; type: 'string' | 'number' | 'boolean' | 'json' }
    >

    const results = []
    for (const [key, config] of Object.entries(importData)) {
      const result = await updateSetting(key, config.value, config.type)
      results.push({ key, ...result })
    }

    const allSuccess = results.every(r => r.success)
    return {
      success: allSuccess,
      results,
      message: allSuccess
        ? 'Settings imported successfully'
        : 'Some settings failed to import',
    }
  } catch (error) {
    console.error('Failed to import settings:', error)
    return { success: false, error: 'Failed to import settings. Invalid JSON format.' }
  }
}

/**
 * Validate setting value against its type
 * Requirements: 16.7
 * 
 * @param value - The value to validate
 * @param type - The expected type
 */
function validateSettingValue(
  value: string,
  type: 'string' | 'number' | 'boolean' | 'json'
): { valid: boolean; error?: string } {
  switch (type) {
    case 'number':
      if (isNaN(parseFloat(value))) {
        return { valid: false, error: 'Value must be a valid number' }
      }
      break
    case 'boolean':
      if (value !== 'true' && value !== 'false') {
        return { valid: false, error: 'Value must be "true" or "false"' }
      }
      break
    case 'json':
      try {
        JSON.parse(value)
      } catch {
        return { valid: false, error: 'Value must be valid JSON' }
      }
      break
    case 'string':
      // String values are always valid
      break
    default:
      return { valid: false, error: 'Invalid setting type' }
  }

  return { valid: true }
}

/**
 * Get settings grouped by category
 * This is a helper function for the UI to organize settings
 */
export async function getSettingsByCategory() {
  try {
    const result = await getAllSettings()
    if (!result.success || !result.data) {
      return { success: false, error: 'Failed to get settings' }
    }

    const categories = {
      variance: {
        title: 'Variance Thresholds',
        description: 'Configure inventory variance alert thresholds',
        settings: [] as typeof result.data,
      },
      inventory: {
        title: 'Inventory Management',
        description: 'Configure inventory-related settings',
        settings: [] as typeof result.data,
      },
      shifts: {
        title: 'Cash Shift Management',
        description: 'Configure cash shift settings',
        settings: [] as typeof result.data,
      },
      notifications: {
        title: 'Notifications',
        description: 'Configure notification preferences',
        settings: [] as typeof result.data,
      },
      general: {
        title: 'General Settings',
        description: 'General system configuration',
        settings: [] as typeof result.data,
      },
    }

    for (const setting of result.data) {
      if (setting.setting_key.includes('variance')) {
        categories.variance.settings.push(setting)
      } else if (setting.setting_key.includes('reorder') || setting.setting_key.includes('stock')) {
        categories.inventory.settings.push(setting)
      } else if (setting.setting_key.includes('shift')) {
        categories.shifts.settings.push(setting)
      } else if (setting.setting_key.includes('notification')) {
        categories.notifications.settings.push(setting)
      } else {
        categories.general.settings.push(setting)
      }
    }

    return { success: true, data: categories }
  } catch (error) {
    console.error('Failed to get settings by category:', error)
    return { success: false, error: 'Failed to get settings by category' }
  }
}
