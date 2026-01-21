'use client'

import { useEffect, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Keyboard Shortcuts Hook
 * Implements global keyboard shortcuts for common actions
 * Requirements: 20.2 - Keyboard navigation for all features
 */

export interface KeyboardShortcut {
  key: string
  ctrl?: boolean
  alt?: boolean
  shift?: boolean
  action: () => void
  description: string
}

export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[]) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in input fields
      const target = event.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return
      }

      for (const shortcut of shortcuts) {
        const keyMatches = event.key.toLowerCase() === shortcut.key.toLowerCase()
        const ctrlMatches = shortcut.ctrl ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey
        const altMatches = shortcut.alt ? event.altKey : !event.altKey
        const shiftMatches = shortcut.shift ? event.shiftKey : !event.shiftKey

        if (keyMatches && ctrlMatches && altMatches && shiftMatches) {
          event.preventDefault()
          shortcut.action()
          break
        }
      }
    },
    [shortcuts]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])
}

/**
 * Global keyboard shortcuts for the application
 */
export function useGlobalKeyboardShortcuts() {
  const router = useRouter()

  const shortcuts: KeyboardShortcut[] = useMemo(() => [
    {
      key: 'h',
      ctrl: true,
      description: 'Go to Dashboard',
      action: () => router.push('/dashboard'),
    },
    {
      key: 'p',
      ctrl: true,
      description: 'Go to POS',
      action: () => router.push('/dashboard/pos'),
    },
    {
      key: 'i',
      ctrl: true,
      description: 'Go to Inventory',
      action: () => router.push('/dashboard/inventory'),
    },
    {
      key: 'd',
      ctrl: true,
      description: 'Go to Documents',
      action: () => router.push('/dashboard/documents'),
    },
    {
      key: 's',
      ctrl: true,
      description: 'Go to Sales',
      action: () => router.push('/dashboard/sales'),
    },
    {
      key: 't',
      ctrl: true,
      description: 'Go to Tasks',
      action: () => router.push('/dashboard/tasks'),
    },
    {
      key: 'n',
      ctrl: true,
      description: 'Go to Notifications',
      action: () => router.push('/dashboard/notifications'),
    },
    {
      key: '/',
      ctrl: true,
      description: 'Show keyboard shortcuts',
      action: () => {
        // This will be handled by the KeyboardShortcutsDialog component
        const event = new CustomEvent('show-keyboard-shortcuts')
        window.dispatchEvent(event)
      },
    },
  ], [router])

  useKeyboardShortcuts(shortcuts)

  return shortcuts
}
