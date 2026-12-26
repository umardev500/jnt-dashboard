import { useEffect, useRef, useState } from 'react'
import {
  InformationCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import type { DirectoryUser } from '../types/user'
import type { Role } from '../types/role'
import { userUpdateFormSchema } from '../lib/user-update'
import type { UserUpdateInput } from '../lib/user-update'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'
import { ChipSelect } from './chip-select'

export function UserEditDialog({
  user,
  roles,
  onSave,
  onClose,
}: {
  user: DirectoryUser
  roles: Role[]
  onSave: (update: UserUpdateInput) => Promise<void>
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [selectedRoles, setSelectedRoles] = useState(() =>
    user.roles.map((role) => role.id),
  )
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saveError, setSaveError] = useState('')
  const availableRoles = [
    ...user.roles,
    ...roles.filter((role) => !user.roles.some((current) => current.id === role.id)),
  ]

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const startedAt = performance.now()
    const formData = new FormData(event.currentTarget)
    const ageValue = String(formData.get('age') ?? '').trim()
    const originalRoleIds = user.roles.map((role) => role.id)
    const update = {
      name: String(formData.get('name') ?? '').trim(),
      username: String(formData.get('username') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      job_title: String(formData.get('job_title') ?? '').trim(),
      bio: String(formData.get('bio') ?? '').trim(),
      age: ageValue ? Number(ageValue) : null,
      role_ids: selectedRoles,
      add_role_ids: selectedRoles.filter((id) => !originalRoleIds.includes(id)),
      remove_role_ids: originalRoleIds.filter((id) => !selectedRoles.includes(id)),
    }
    const result = userUpdateFormSchema.safeParse(update)
    if (!result.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        const field = String(issue.path[0] ?? 'form')
        nextErrors[field] ??= issue.message
      }
      setErrors(nextErrors)
      setSaveError('Please correct the highlighted fields.')
      return
    }

    setErrors({})
    setSaveError('')
    setSaving(true)
    let saved = false
    try {
      console.log(`PATCH /api/users/${user.id} request body:`, result.data)
      await onSave(result.data)
      saved = true
    } catch {
      setSaveError('Could not save user changes. Please try again.')
    }
    const remaining = Math.max(0, 300 - (performance.now() - startedAt))
    if (remaining) await new Promise((resolve) => window.setTimeout(resolve, remaining))
    setSaving(false)
    if (saved) dialog.current?.close()
  }

  return (
    <dialog
      {...(saving ? {} : backdropDismiss)}
      ref={dialog}
      className="scanner-dialog scanner-edit-dialog user-edit-preview"
      onClose={onClose}
      onCancel={(event) => {
        if (saving) event.preventDefault()
      }}
      aria-labelledby="user-edit-title"
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="user-edit-title">Edit user</h2>
          <p className="scanner-edit-note">
            Update profile details for @{user.username}.
          </p>
        </div>
        <button
          type="button"
          aria-label="Close edit user dialog"
          disabled={saving}
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <form className="scanner-edit-form" onSubmit={submit} noValidate>
        <div className="scanner-edit-grid user-edit-grid">
          <label>
            Name
            <input
              name="name"
              maxLength={100}
              defaultValue={user.name}
              disabled={saving}
              className={errors.name ? 'user-input-error' : undefined}
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name && <small className="user-field-error">{errors.name}</small>}
          </label>
          <label>
            Username
            <input
              name="username"
              minLength={3}
              maxLength={50}
              required
              defaultValue={user.username}
              disabled={saving}
              className={errors.username ? 'user-input-error' : undefined}
              aria-invalid={Boolean(errors.username)}
            />
            {errors.username && (
              <small className="user-field-error">{errors.username}</small>
            )}
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              maxLength={254}
              required
              defaultValue={user.email}
              disabled={saving}
              className={errors.email ? 'user-input-error' : undefined}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && <small className="user-field-error">{errors.email}</small>}
          </label>
          <label>
            Phone
            <input
              name="phone"
              maxLength={50}
              required
              defaultValue={user.phone}
              disabled={saving}
              className={errors.phone ? 'user-input-error' : undefined}
              aria-invalid={Boolean(errors.phone)}
            />
            {errors.phone && <small className="user-field-error">{errors.phone}</small>}
          </label>
          <label>
            Job title
            <input
              name="job_title"
              maxLength={100}
              defaultValue={user.job_title}
              disabled={saving}
              className={errors.job_title ? 'user-input-error' : undefined}
              aria-invalid={Boolean(errors.job_title)}
            />
            {errors.job_title && (
              <small className="user-field-error">{errors.job_title}</small>
            )}
          </label>
          <label>
            Age
            <input
              name="age"
              type="number"
              min={1}
              defaultValue={user.age ?? ''}
              disabled={saving}
              className={errors.age ? 'user-input-error' : undefined}
              aria-invalid={Boolean(errors.age)}
            />
            {errors.age && <small className="user-field-error">{errors.age}</small>}
          </label>
          <label>
            Bio
            <textarea
              name="bio"
              rows={3}
              maxLength={500}
              defaultValue={user.bio}
              disabled={saving}
              className={errors.bio ? 'user-input-error' : undefined}
              aria-invalid={Boolean(errors.bio)}
            />
            {errors.bio && <small className="user-field-error">{errors.bio}</small>}
          </label>
          <ChipSelect
            id="edit-user-role-input"
            label="Roles"
            options={availableRoles}
            selectedIds={selectedRoles}
            className="user-edit-roles"
            disabled={saving}
            error={errors.role_ids}
            onChange={setSelectedRoles}
          />
        </div>
        <div className="user-edit-notice" role="note">
          <InformationCircleIcon aria-hidden="true" />
          <span>Role changes are sent as additions and removals.</span>
        </div>
        {saveError && (
          <p className="scanner-status-error" role="alert">
            {saveError}
          </p>
        )}
        <div className="scanner-edit-actions">
          <button
            type="button"
            className="details-button"
            disabled={saving}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" className="scanner-save-button" disabled={saving}>
            {saving && <span className="scanner-button-spinner" aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
