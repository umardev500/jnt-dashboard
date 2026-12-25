import { useEffect, useRef } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import type { DirectoryUser } from '../types/user'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

export function UserDeleteDialog({
  user,
  onClose,
}: {
  user: DirectoryUser
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      className="scanner-dialog scanner-edit-dialog"
      onClose={onClose}
      aria-labelledby="user-delete-title"
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="user-delete-title">Delete user</h2>
          <p className="scanner-edit-note">
            This action will remove a user from the directory.
          </p>
        </div>
        <button
          aria-label="Close delete user dialog"
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <p className="scanner-delete-message">
        Delete <strong>{user.name}</strong> (@{user.username})?
      </p>
      <p className="scanner-preview-notice">
        User deletion is not connected yet.
      </p>
      <div className="scanner-edit-actions">
        <button
          type="button"
          className="details-button"
          onClick={() => dialog.current?.close()}
        >
          Cancel
        </button>
        <button
          type="button"
          className="scanner-danger-button"
          disabled
          title="User delete API is not connected yet"
        >
          Delete user
        </button>
      </div>
    </dialog>
  )
}
