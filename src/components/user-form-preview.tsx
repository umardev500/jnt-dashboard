import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDownIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

const demoRoles = [
  'Operations',
  'Customer Support',
  'Warehouse Staff',
  'Dispatch Coordinator',
  'Finance',
  'Human Resources',
  'Sales',
  'Reporting Analyst',
  'Quality Assurance',
  'Regional Manager',
].map((name, index) => ({ id: -index - 1, name }))

export function UserFormPreview({
  roles: directoryRoles,
  onClose,
}: {
  roles: { id: number; name: string }[]
  onClose: () => void
}) {
  const roles = [
    ...directoryRoles,
    ...demoRoles.filter(
      (demo) =>
        !directoryRoles.some(
          (role) =>
            role.id === demo.id ||
            role.name.toLowerCase() === demo.name.toLowerCase(),
        ),
    ),
  ]
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [notice, setNotice] = useState(false)
  const [selected, setSelected] = useState<number[]>([])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [roleError, setRoleError] = useState(false)
  const roleInput = useRef<HTMLInputElement>(null)
  const roleControl = useRef<HTMLDivElement>(null)
  const [menuPosition, setMenuPosition] = useState<{
    left: number
    width: number
    maxHeight: number
    top?: number
    bottom?: number
  } | null>(null)
  const matches = roles.filter((role) =>
    role.name.toLowerCase().includes(query.toLowerCase()),
  )
  function toggleRole(id: number) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    )
    setQuery('')
    setActive(0)
    setRoleError(false)
    setNotice(false)
  }
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  useLayoutEffect(() => {
    if (!open || !roleControl.current) return
    const control = roleControl.current
    function positionMenu() {
      const rect = control.getBoundingClientRect()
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
    observer.observe(control)
    window.addEventListener('resize', positionMenu)
    window.addEventListener('scroll', positionMenu, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', positionMenu)
      window.removeEventListener('scroll', positionMenu, true)
    }
  }, [open, matches.length])

  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      className="user-form-preview"
      onClose={onClose}
      aria-labelledby="add-user-title"
    >
      <div className="user-form-dialog-header">
        <div>
          <h2 id="add-user-title">Add user</h2>
          <p className="user-form-description">User profile form preview.</p>
        </div>
        <button
          className="user-form-close"
          aria-label="Close form"
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <form
        className="user-form-body"
        onSubmit={(event) => {
          event.preventDefault()
          if (!selected.length) {
            setRoleError(true)
            roleInput.current?.focus()
            return
          }
          setNotice(true)
        }}
      >
        <div className="user-form-fields">
          <label>
            Username
            <input placeholder="Enter username" required />
          </label>
          <label>
            Email
            <input type="email" placeholder="Enter email address" required />
          </label>
          <label>
            Phone
            <input type="tel" placeholder="Enter phone number" />
          </label>
          <div
            className="user-form-role-field"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setOpen(false)
            }}
          >
            <label htmlFor="user-role-input">Roles</label>
            <div
              ref={roleControl}
              className="user-role-control"
              onClick={() => roleInput.current?.focus()}
            >
              {roles
                .filter((role) => selected.includes(role.id))
                .map((role) => (
                  <span className="user-role-chip" key={role.id}>
                    {role.name}
                    <button
                      type="button"
                      aria-label={`Remove ${role.name}`}
                      onClick={() => toggleRole(role.id)}
                    >
                      <XMarkIcon />
                    </button>
                  </span>
                ))}
              <input
                id="user-role-input"
                ref={roleInput}
                role="combobox"
                aria-expanded={open}
                aria-controls="user-role-options"
                aria-autocomplete="list"
                aria-activedescendant={
                  open && matches[active]
                    ? `user-role-option-${matches[active].id}`
                    : undefined
                }
                aria-invalid={roleError}
                placeholder={selected.length ? '' : 'Select roles'}
                value={query}
                disabled={!roles.length}
                onFocus={() => setOpen(true)}
                onClick={() => setOpen(true)}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setActive(0)
                  setOpen(true)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault()
                    setOpen(true)
                    setActive((index) =>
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
                    if (matches[active]) toggleRole(matches[active].id)
                  } else if (event.key === 'Escape' && open) {
                    event.preventDefault()
                    event.stopPropagation()
                    setOpen(false)
                  } else if (
                    event.key === 'Backspace' &&
                    !query &&
                    selected.length
                  ) {
                    toggleRole(selected[selected.length - 1])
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
                className="user-role-options"
                style={menuPosition}
                id="user-role-options"
                role="listbox"
                aria-multiselectable="true"
              >
                {matches.length ? (
                  matches.map((role, index) => (
                    <div
                      key={role.id}
                      id={`user-role-option-${role.id}`}
                      role="option"
                      aria-selected={selected.includes(role.id)}
                      className={index === active ? 'is-active' : undefined}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => toggleRole(role.id)}
                    >
                      {role.name}
                      {selected.includes(role.id) ? ' ✓' : ''}
                    </div>
                  ))
                ) : (
                  <div>No roles found</div>
                )}
              </div>
            )}
            {roleError && (
              <small className="user-form-role-help" role="alert">
                Select at least one role.
              </small>
            )}
          </div>
        </div>
        {notice && (
          <p className="user-form-description" role="status">
            This form is a visual preview. No user was created.
          </p>
        )}
        <div className="user-form-actions">
          <button
            type="button"
            className="user-form-secondary"
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" className="user-form-primary">
            Add user
          </button>
        </div>
      </form>
    </dialog>
  )
}
