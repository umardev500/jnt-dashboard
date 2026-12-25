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
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="scanner-edit-grid user-edit-grid">
          <label>
            Name
            <input defaultValue={user.name} />
          </label>
          <label>
            Username
            <input defaultValue={user.username} />
          </label>
          <label>
            Email
            <input type="email" defaultValue={user.email} />
          </label>
          <label>
            Phone
            <input defaultValue={user.phone} />
          </label>
          <label>
            Job title
            <input defaultValue={user.job_title} />
          </label>
          <label>
            Age
            <input type="number" min={1} defaultValue={user.age ?? ''} />
          </label>
          <label>
            Bio
            <textarea rows={3} defaultValue={user.bio} />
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
          <span>Editing is a preview. Changes can’t be saved yet.</span>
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
            disabled
            title="User update API is not connected yet"
          >
            Save changes
          </button>
        </div>
      </form>
    </dialog>
  )
}
