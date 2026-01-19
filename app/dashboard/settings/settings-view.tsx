'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import {
  getSettingsByCategory,
  updateMultipleSettings,
  resetSettingToDefault,
  exportSettings,
  importSettings,
  initializeDefaultSettings,
} from '@/lib/actions/settings'
import { Download, Upload, RotateCcw, Save, Loader2 } from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'

interface User {
  id: string
  full_name: string
  role: string
}

interface Setting {
  id: string
  setting_key: string
  setting_value: string
  setting_type: 'string' | 'number' | 'boolean' | 'json'
  updated_by: string | null
  updated_at: Date
}

interface SettingsCategory {
  title: string
  description: string
  settings: Setting[]
}

interface SettingsViewProps {
  user: User
}

export function SettingsView({ user }: SettingsViewProps) {
  const [categories, setCategories] = useState<Record<string, SettingsCategory>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [changes, setChanges] = useState<Record<string, { value: string; type: string }>>({})

  useEffect(() => {
    loadSettings()
  }, [])

  async function loadSettings() {
    setLoading(true)
    try {
      // Initialize default settings first
      await initializeDefaultSettings()
      
      const result = await getSettingsByCategory()
      if (result.success && result.data) {
        setCategories(result.data)
      } else {
        toast.error('Failed to load settings')
      }
    } catch (error) {
      console.error('Failed to load settings:', error)
      toast.error('Failed to load settings')
    } finally {
      setLoading(false)
    }
  }

  function handleChange(key: string, value: string, type: string) {
    setChanges((prev) => ({
      ...prev,
      [key]: { value, type },
    }))
  }

  async function handleSave() {
    if (Object.keys(changes).length === 0) {
      toast.info('No changes to save')
      return
    }

    setSaving(true)
    try {
      const settingsToUpdate = Object.entries(changes).map(([key, config]) => ({
        key,
        value: config.value,
        type: config.type as 'string' | 'number' | 'boolean' | 'json',
      }))

      const result = await updateMultipleSettings(settingsToUpdate)
      if (result.success) {
        toast.success('Settings saved successfully')
        setChanges({})
        await loadSettings()
      } else {
        toast.error(result.error || 'Failed to save settings')
      }
    } catch (error) {
      console.error('Failed to save settings:', error)
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  async function handleReset(key: string) {
    try {
      const result = await resetSettingToDefault(key)
      if (result.success) {
        toast.success('Setting reset to default')
        // Remove from changes if it was there
        setChanges((prev) => {
          const newChanges = { ...prev }
          delete newChanges[key]
          return newChanges
        })
        await loadSettings()
      } else {
        toast.error(result.error || 'Failed to reset setting')
      }
    } catch (error) {
      console.error('Failed to reset setting:', error)
      toast.error('Failed to reset setting')
    }
  }

  async function handleExport() {
    try {
      const result = await exportSettings()
      if (result.success && result.data) {
        // Create a blob and download
        const blob = new Blob([result.data], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `settings-export-${new Date().toISOString().split('T')[0]}.json`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
        toast.success('Settings exported successfully')
      } else {
        toast.error('Failed to export settings')
      }
    } catch (error) {
      console.error('Failed to export settings:', error)
      toast.error('Failed to export settings')
    }
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const result = await importSettings(text)
      if (result.success) {
        toast.success('Settings imported successfully')
        await loadSettings()
      } else {
        toast.error(result.error || 'Failed to import settings')
      }
    } catch (error) {
      console.error('Failed to import settings:', error)
      toast.error('Failed to import settings')
    }
  }

  function renderSettingInput(setting: Setting) {
    const currentValue = changes[setting.setting_key]?.value ?? setting.setting_value
    const hasChanges = setting.setting_key in changes

    switch (setting.setting_type) {
      case 'boolean':
        return (
          <div className="flex items-center justify-between">
            <Label htmlFor={setting.setting_key} className="flex-1">
              {formatSettingKey(setting.setting_key)}
            </Label>
            <div className="flex items-center gap-2">
              <Switch
                id={setting.setting_key}
                checked={currentValue === 'true'}
                onCheckedChange={(checked) =>
                  handleChange(setting.setting_key, checked.toString(), setting.setting_type)
                }
              />
              {hasChanges && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleReset(setting.setting_key)}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )

      case 'number':
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor={setting.setting_key}>
                {formatSettingKey(setting.setting_key)}
              </Label>
              {hasChanges && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleReset(setting.setting_key)}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
            </div>
            <Input
              id={setting.setting_key}
              type="number"
              value={currentValue}
              onChange={(e) =>
                handleChange(setting.setting_key, e.target.value, setting.setting_type)
              }
              className={hasChanges ? 'border-yellow-500' : ''}
            />
          </div>
        )

      case 'json':
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor={setting.setting_key}>
                {formatSettingKey(setting.setting_key)}
              </Label>
              {hasChanges && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleReset(setting.setting_key)}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
            </div>
            <Textarea
              id={setting.setting_key}
              value={currentValue}
              onChange={(e) =>
                handleChange(setting.setting_key, e.target.value, setting.setting_type)
              }
              className={hasChanges ? 'border-yellow-500' : ''}
              rows={3}
            />
          </div>
        )

      case 'string':
      default:
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor={setting.setting_key}>
                {formatSettingKey(setting.setting_key)}
              </Label>
              {hasChanges && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleReset(setting.setting_key)}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
            </div>
            <Input
              id={setting.setting_key}
              type="text"
              value={currentValue}
              onChange={(e) =>
                handleChange(setting.setting_key, e.target.value, setting.setting_type)
              }
              className={hasChanges ? 'border-yellow-500' : ''}
            />
          </div>
        )
    }
  }

  function formatSettingKey(key: string): string {
    return key
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const hasChanges = Object.keys(changes).length > 0

  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button onClick={handleSave} disabled={!hasChanges || saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
          {hasChanges && (
            <span className="text-sm text-muted-foreground">
              {Object.keys(changes).length} unsaved change(s)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button variant="outline" asChild>
            <label htmlFor="import-file" className="cursor-pointer">
              <Upload className="mr-2 h-4 w-4" />
              Import
              <input
                id="import-file"
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImport}
              />
            </label>
          </Button>
        </div>
      </div>

      {/* Settings Categories */}
      <Tabs defaultValue="variance" className="space-y-4">
        <TabsList>
          {Object.entries(categories).map(([key, category]) => (
            <TabsTrigger key={key} value={key}>
              {category.title}
            </TabsTrigger>
          ))}
        </TabsList>

        {Object.entries(categories).map(([key, category]) => (
          <TabsContent key={key} value={key} className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{category.title}</CardTitle>
                <CardDescription>{category.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {category.settings.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No settings in this category
                  </p>
                ) : (
                  category.settings.map((setting) => (
                    <div key={setting.id}>{renderSettingInput(setting)}</div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
