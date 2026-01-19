'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Keyboard } from 'lucide-react'

/**
 * Keyboard Shortcuts Dialog
 * Displays available keyboard shortcuts to users
 * Requirements: 20.2 - Keyboard navigation for all features
 */

interface Shortcut {
  keys: string[]
  description: string
}

const shortcuts: Shortcut[] = [
  { keys: ['Ctrl', 'H'], description: 'Go to Dashboard' },
  { keys: ['Ctrl', 'P'], description: 'Go to POS' },
  { keys: ['Ctrl', 'I'], description: 'Go to Inventory' },
  { keys: ['Ctrl', 'D'], description: 'Go to Documents' },
  { keys: ['Ctrl', 'S'], description: 'Go to Sales' },
  { keys: ['Ctrl', 'T'], description: 'Go to Tasks' },
  { keys: ['Ctrl', 'N'], description: 'Go to Notifications' },
  { keys: ['Ctrl', '/'], description: 'Show this dialog' },
  { keys: ['Esc'], description: 'Close dialogs' },
  { keys: ['Tab'], description: 'Navigate forward' },
  { keys: ['Shift', 'Tab'], description: 'Navigate backward' },
  { keys: ['Enter'], description: 'Activate focused element' },
  { keys: ['Space'], description: 'Activate buttons/checkboxes' },
  { keys: ['Arrow Keys'], description: 'Navigate within grids' },
]

export function KeyboardShortcutsDialog() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const handleShowShortcuts = () => setOpen(true)
    window.addEventListener('show-keyboard-shortcuts', handleShowShortcuts)
    return () => window.removeEventListener('show-keyboard-shortcuts', handleShowShortcuts)
  }, [])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" aria-hidden="true" />
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Use these keyboard shortcuts to navigate the application quickly
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3">
            {shortcuts.map((shortcut, index) => (
              <div
                key={index}
                className="flex items-center justify-between py-2 border-b last:border-0"
              >
                <span className="text-sm text-muted-foreground">
                  {shortcut.description}
                </span>
                <div className="flex gap-1">
                  {shortcut.keys.map((key, keyIndex) => (
                    <kbd
                      key={keyIndex}
                      className="px-2 py-1 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-200 rounded-md dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600"
                    >
                      {key}
                    </kbd>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="text-xs text-muted-foreground pt-4 border-t">
            <p>
              <strong>Note:</strong> Keyboard shortcuts work when not typing in input fields.
              Press <kbd className="px-1 py-0.5 text-xs font-semibold bg-gray-100 border border-gray-200 rounded dark:bg-gray-700 dark:border-gray-600">Ctrl</kbd> + <kbd className="px-1 py-0.5 text-xs font-semibold bg-gray-100 border border-gray-200 rounded dark:bg-gray-700 dark:border-gray-600">/</kbd> anytime to see this dialog.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
