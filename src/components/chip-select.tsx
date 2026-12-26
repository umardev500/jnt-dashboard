import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronDownIcon } from '@heroicons/react/24/outline'
import { Chip } from './chip'

type ChipSelectOption = { id: number; name: string }

export function ChipSelect({
  id,
  label,
  options,
  selectedIds,
  onChange,
  error,
  className = '',
  disabled = false,
}: {
  id: string
  label: string
  options: ChipSelectOption[]
  selectedIds: number[]
  onChange: (ids: number[]) => void
  error?: string
  className?: string
  disabled?: boolean
}) {
  const control = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [menuPosition, setMenuPosition] = useState<{
    left: number
    width: number
    maxHeight: number
    top?: number
    bottom?: number
  } | null>(null)
  const matches = options.filter((option) =>
    option.name.toLowerCase().includes(query.toLowerCase()),
  )
  const listId = `${id}-options`
  const errorId = `${id}-error`

  function toggleOption(optionId: number) {
    onChange(
      selectedIds.includes(optionId)
        ? selectedIds.filter((id) => id !== optionId)
        : [...selectedIds, optionId],
    )
    setQuery('')
    setActiveIndex(0)
  }

  useLayoutEffect(() => {
    if (!open || !control.current) return
    const element = control.current
    function positionMenu() {
      const rect = element.getBoundingClientRect()
      const gap = 4
      const margin = 8
      const below = window.innerHeight - rect.bottom - gap - margin
      const above = rect.top - gap - margin
      const desiredHeight = Math.min(180, Math.max(1, matches.length) * 38 + 2)
      const flip = below < desiredHeight && above > below
      setMenuPosition({
        left: rect.left,
        width: rect.width,
        maxHeight: Math.max(0, Math.min(180, flip ? above : below)),
        ...(flip
          ? { bottom: window.innerHeight - rect.top + gap }
          : { top: rect.bottom + gap }),
      })
    }
    positionMenu()
    const observer = new ResizeObserver(positionMenu)
    observer.observe(element)
    window.addEventListener('resize', positionMenu)
    window.addEventListener('scroll', positionMenu, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', positionMenu)
      window.removeEventListener('scroll', positionMenu, true)
    }
  }, [open, matches.length])

  return (
    <div
      className={`user-form-role-field ${className}`.trim()}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <label htmlFor={id}>{label}</label>
      <div
        ref={control}
        className={`user-role-control${error ? ' user-input-error' : ''}`}
        onClick={() => input.current?.focus()}
      >
        {options
          .filter((option) => selectedIds.includes(option.id))
          .map((option) => (
            <Chip
              key={option.id}
              removeLabel={`Remove ${option.name}`}
              disabled={disabled}
              onRemove={() => toggleOption(option.id)}
            >
              {option.name}
            </Chip>
          ))}
        <input
          id={id}
          ref={input}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && matches[activeIndex]
              ? `${id}-option-${matches[activeIndex].id}`
              : undefined
          }
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          placeholder={selectedIds.length ? '' : 'Select options'}
          value={query}
          disabled={disabled || !options.length}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(0)
            setOpen(true)
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              setOpen(true)
              setActiveIndex((index) =>
                Math.max(
                  0,
                  Math.min(
                    matches.length - 1,
                    index + (event.key === 'ArrowDown' ? 1 : -1),
                  ),
                ),
              )
            } else if (event.key === 'Enter' && open) {
              event.preventDefault()
              if (matches[activeIndex]) toggleOption(matches[activeIndex].id)
            } else if (event.key === 'Escape' && open) {
              event.preventDefault()
              event.stopPropagation()
              setOpen(false)
            } else if (
              event.key === 'Backspace' &&
              !query &&
              selectedIds.length
            ) {
              toggleOption(selectedIds[selectedIds.length - 1])
            }
          }}
        />
        <ChevronDownIcon
          className="user-role-chevron"
          aria-hidden="true"
        />
      </div>
      {open && menuPosition && (
        <div
          id={listId}
          className="user-role-options"
          style={menuPosition}
          role="listbox"
          aria-label={label}
          aria-multiselectable="true"
        >
          {matches.length ? (
            matches.map((option, index) => (
              <div
                key={option.id}
                id={`${id}-option-${option.id}`}
                role="option"
                aria-selected={selectedIds.includes(option.id)}
                className={index === activeIndex ? 'is-active' : undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => toggleOption(option.id)}
              >
                {option.name}
                {selectedIds.includes(option.id) ? ' ✓' : ''}
              </div>
            ))
          ) : (
            <div>No options found</div>
          )}
        </div>
      )}
      {error && (
        <small id={errorId} className="user-field-error" role="alert">
          {error}
        </small>
      )}
    </div>
  )
}
