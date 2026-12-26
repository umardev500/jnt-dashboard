import { useEffect, useRef, useState } from 'react'
import {
  InformationCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import type { DirectoryUser } from '../types/user'
import type { Role } from '../types/role'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'
import { ChipSelect } from './chip-select'

export function UserEditDialog({
  user,
  roles,
  onClose,
}: {
  user: DirectoryUser
  roles: Role[]
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [selectedRoles, setSelectedRoles] = useState(() =>
    user.roles.map((role) => role.id),
  )
  const availableRoles = [
    ...user.roles,
    ...roles.filter((role) => !user.roles.some((current) => current.id === role.id)),
  ]
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      className="scanner-dialog scanner-edit-dialog user-edit-preview"
      onClose={onClose}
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
          aria-label="Close edit user dialog"
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <form
        className="scanner-edit-form"
        onSubmit={(event) => {
          event.preventDefault()
          const formData = new FormData(event.currentTarget)
          const age = String(formData.get('age') ?? '').trim()
          console.log('User update form data:', {
            name: String(formData.get('name') ?? '').trim(),
            username: String(formData.get('username') ?? '').trim(),
            email: String(formData.get('email') ?? '').trim(),
            phone: String(formData.get('phone') ?? '').trim(),
            job_title: String(formData.get('job_title') ?? '').trim(),
            age: age ? Number(age) : null,
            bio: String(formData.get('bio') ?? '').trim(),
            role_ids: selectedRoles,
          })
        }}
      >
        <div className="scanner-edit-grid user-edit-grid">
          <label>
            Name
            <input name="name" defaultValue={user.name} />
          </label>
          <label>
            Username
            <input name="username" defaultValue={user.username} />
          </label>
          <label>
            Email
            <input name="email" type="email" defaultValue={user.email} />
          </label>
          <label>
            Phone
            <input name="phone" defaultValue={user.phone} />
          </label>
          <label>
            Job title
            <input name="job_title" defaultValue={user.job_title} />
          </label>
          <label>
            Age
            <input
              name="age"
              type="number"
              min={1}
              defaultValue={user.age ?? ''}
            />
          </label>
          <label>
            Bio
            <textarea name="bio" rows={3} defaultValue={user.bio} />
          </label>
          <ChipSelect
            id="edit-user-role-input"
            label="Roles"
            options={availableRoles}
            selectedIds={selectedRoles}
            className="user-edit-roles"
            onChange={setSelectedRoles}
          />
        </div>
        <div className="user-edit-notice" role="note">
          <InformationCircleIcon aria-hidden="true" />
          <span>Saving is not connected yet. Submit to log the form data.</span>
        </div>
        <div className="scanner-edit-actions">
          <button
            type="button"
            className="details-button"
            onClick={() => dialog.current?.close()}
          >
            Close
          </button>
          <button
            type="submit"
            className="scanner-save-button"
          >
            Save changes
          </button>
        </div>
      </form>
    </dialog>
  )
}
