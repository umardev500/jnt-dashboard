import { useEffect, useRef, useState } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Toaster } from 'react-hot-toast'
import { userCreateSchema } from '../lib/user-create'
import type { UserCreateInput } from '../lib/user-create'
import { ChipSelect } from './chip-select'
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
  function clearFieldError(field: string) {
    setErrors((current) => ({ ...current, [field]: '' }))
  }
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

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
            if (nextErrors.role_ids)
              dialog.current
                ?.querySelector<HTMLInputElement>('#user-role-input')
                ?.focus()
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
          <ChipSelect
            id="user-role-input"
            label="Roles"
            options={roles}
            selectedIds={selected}
            error={errors.role_ids}
            onChange={(next) => {
              setSelected(next)
              clearFieldError('role_ids')
            }}
          />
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
