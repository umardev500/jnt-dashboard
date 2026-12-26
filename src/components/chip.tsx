import type { ReactNode } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'

export function Chip({
  children,
  onRemove,
  removeLabel,
  disabled = false,
}: {
  children: ReactNode
  onRemove?: () => void
  removeLabel?: string
  disabled?: boolean
}) {
  return (
    <span className="chip">
      {children}
      {onRemove && (
        <button
          className="chip-remove"
          type="button"
          aria-label={removeLabel ?? 'Remove item'}
          disabled={disabled}
          onClick={onRemove}
        >
          <XMarkIcon aria-hidden="true" />
        </button>
      )}
    </span>
  )
}
