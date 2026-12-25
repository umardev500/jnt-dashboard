import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDownIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { Toaster } from 'react-hot-toast'
import { userCreateSchema } from '../lib/user-create'
import type { UserCreateInput } from '../lib/user-create'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

export function UserFormPreview({
  roles,
  onClose,
  onSave,
}: {
  roles: { id: number; name: string }[]
  onClose: () => void
  onSave: (input: UserCreateInput) => Promise<void>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [selected, setSelected] = useState<number[]>([])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const roleInput = useRef<HTMLInputElement>(null)
  const roleControl = useRef<HTMLDivElement>(null)
  const [menuPosition, setMenuPosition] = useState<{
    left: number
    width: number
    maxHeight: number
    top?: number
    bottom?: number
  } | null>(null)
  function clearFieldError(field: string) {
    setErrors((current) => ({ ...current, [field]: '' }))
  }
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
    setErrors((current) => ({ ...current, role_ids: '' }))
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
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: '12px',
            background: '#252938',
            color: '#fff',
            boxShadow: '0 8px 28px #171a2b26',
          },
        }}
      />
      <div className="user-form-dialog-header">
        <div>
          <h2 id="add-user-title">Add user</h2>
          <p className="user-form-description">
            Create a user and assign one or more roles.
          </p>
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
        noValidate
        onSubmit={async (event) => {
          event.preventDefault()
          const formData = new FormData(event.currentTarget)
          const result = userCreateSchema.safeParse({
            username: String(formData.get('username') ?? ''),
            email: String(formData.get('email') ?? ''),
            phone: String(formData.get('phone') ?? ''),
            role_ids: selected,
          })
          if (!result.success) {
            const nextErrors: Record<string, string> = {}
            for (const issue of result.error.issues) {
              const field = String(issue.path[0] ?? 'form')
              nextErrors[field] ??= issue.message
            }
            setErrors(nextErrors)
            if (nextErrors.role_ids) roleInput.current?.focus()
            return
          }

          setErrors({})
          setSubmitting(true)
          const startedAt = performance.now()
          let created = false
          try {
            await onSave(result.data)
            created = true
          } catch {
            // The caller reports API failures with a toast.
          } finally {
            const remaining = Math.max(0, 250 - (performance.now() - startedAt))
            if (remaining > 0)
              await new Promise((resolve) =>
                window.setTimeout(resolve, remaining),
              )
            setSubmitting(false)
            if (created) dialog.current?.close()
          }
        }}
      >
        <div className="user-form-fields">
          <label>
            Username
            <input
              name="username"
              minLength={3}
              maxLength={50}
              className={errors.username ? 'user-input-error' : undefined}
              aria-invalid={Boolean(errors.username)}
              aria-describedby={
                errors.username ? 'user-username-error' : undefined
              }
              placeholder="Enter username"
              onChange={() => clearFieldError('username')}
            />
            {errors.username && (
              <small id="user-username-error" className="user-field-error">
                {errors.username}
              </small>
            )}
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              maxLength={254}
              className={errors.email ? 'user-input-error' : undefined}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'user-email-error' : undefined}
              placeholder="Enter email address"
              onChange={() => clearFieldError('email')}
            />
            {errors.email && (
              <small id="user-email-error" className="user-field-error">
                {errors.email}
              </small>
            )}
          </label>
          <label>
            Phone
            <input
              name="phone"
              type="tel"
              minLength={10}
              maxLength={15}
              className={errors.phone ? 'user-input-error' : undefined}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'user-phone-error' : undefined}
              placeholder="Enter phone number"
              onChange={() => clearFieldError('phone')}
            />
            {errors.phone && (
              <small id="user-phone-error" className="user-field-error">
                {errors.phone}
              </small>
            )}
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
              className={`user-role-control${errors.role_ids ? ' user-input-error' : ''}`}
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
                aria-invalid={Boolean(errors.role_ids)}
                aria-describedby={
                  errors.role_ids ? 'user-roles-error' : undefined
                }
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
            {errors.role_ids && (
              <small
                id="user-roles-error"
                className="user-field-error"
                role="alert"
              >
                {errors.role_ids}
              </small>
            )}
          </div>
        </div>
        <div className="user-form-actions">
          <button
            type="button"
            className="user-form-secondary"
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="user-form-primary"
            disabled={submitting}
          >
            {submitting && (
              <span className="activity-refresh-spinner" aria-hidden="true" />
            )}
            {submitting ? 'Creating user' : 'Create user'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
