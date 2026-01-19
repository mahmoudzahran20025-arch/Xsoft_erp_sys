'use client'

import * as React from 'react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { z } from 'zod'

type CellType = 'text' | 'number' | 'date' | 'select'

interface EditableCellProps {
  value: any
  type?: CellType
  readonly?: boolean
  autoCalculated?: boolean
  validation?: z.ZodSchema
  onChange?: (value: any) => void
  error?: string
  options?: Array<{ label: string; value: string }>
  className?: string
}

export function EditableCell({
  value,
  type = 'text',
  readonly = false,
  autoCalculated = false,
  validation,
  onChange,
  error,
  options = [],
  className,
}: EditableCellProps) {
  const [isEditing, setIsEditing] = React.useState(false)
  const [localValue, setLocalValue] = React.useState(value)
  const [validationError, setValidationError] = React.useState<string | undefined>(error)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    setLocalValue(value)
  }, [value])

  React.useEffect(() => {
    setValidationError(error)
  }, [error])

  React.useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  const handleBlur = () => {
    setIsEditing(false)
    
    // Validate if validation schema provided
    if (validation) {
      try {
        validation.parse(localValue)
        setValidationError(undefined)
        onChange?.(localValue)
      } catch (err) {
        if (err instanceof z.ZodError) {
          setValidationError(err.errors[0]?.message)
        }
      }
    } else {
      onChange?.(localValue)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleBlur()
    } else if (e.key === 'Escape') {
      setLocalValue(value)
      setIsEditing(false)
      setValidationError(undefined)
    }
  }

  // Readonly cell (gray background)
  if (readonly) {
    return (
      <div
        className={cn(
          'min-h-[40px] rounded px-3 py-2 text-sm',
          'bg-gray-100 text-gray-700',
          className
        )}
      >
        {value?.toString() || '-'}
      </div>
    )
  }

  // Auto-calculated cell (yellow background, italic, not-allowed cursor)
  if (autoCalculated) {
    return (
      <div
        className={cn(
          'min-h-[40px] cursor-not-allowed rounded px-3 py-2 text-sm italic',
          'bg-yellow-50 text-gray-900',
          className
        )}
        title="Auto-calculated field"
      >
        {value?.toString() || '-'}
      </div>
    )
  }

  // Editable cell (white background)
  if (type === 'select' && options.length > 0) {
    return (
      <div className={cn('min-h-[40px]', className)}>
        <Select
          value={localValue?.toString()}
          onValueChange={(newValue) => {
            setLocalValue(newValue)
            onChange?.(newValue)
          }}
        >
          <SelectTrigger
            className={cn(
              'h-10 bg-white',
              validationError && 'border-red-500'
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {validationError && (
          <p className="mt-1 text-xs text-red-500">{validationError}</p>
        )}
      </div>
    )
  }

  if (isEditing) {
    return (
      <div className={cn('min-h-[40px]', className)}>
        <Input
          ref={inputRef}
          type={type === 'number' ? 'number' : type === 'date' ? 'date' : 'text'}
          value={localValue?.toString() || ''}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className={cn(
            'h-10 bg-white',
            validationError && 'border-red-500'
          )}
        />
        {validationError && (
          <p className="mt-1 text-xs text-red-500">{validationError}</p>
        )}
      </div>
    )
  }

  return (
    <div
      className={cn(
        'min-h-[40px] cursor-pointer rounded px-3 py-2 text-sm transition-colors',
        'bg-white hover:bg-gray-50',
        validationError && 'border border-red-500',
        className
      )}
      onClick={() => setIsEditing(true)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          setIsEditing(true)
        }
      }}
    >
      {localValue?.toString() || '-'}
      {validationError && (
        <p className="mt-1 text-xs text-red-500">{validationError}</p>
      )}
    </div>
  )
}
