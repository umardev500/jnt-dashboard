import { useEffect, useRef, useState } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import type { DirectoryUser } from '../types/user'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

export type UserAction = 'delete' | 'restore' | 'hard-delete'

export function UserDeleteDialog({
  user,
  action,
  onConfirm,
  onClose,
}: {
  user: DirectoryUser
  action: UserAction
  onConfirm: () => Promise<void>
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const hardDelete = action === 'hard-delete'
  const restoring = action === 'restore'
  const title = hardDelete
    ? 'Permanently delete user'
    : restoring
      ? 'Restore user'
      : 'Delete user'
  const buttonLabel = hardDelete
    ? 'Permanently delete'
    : restoring
      ? 'Restore user'
      : 'Delete user'

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function confirm() {
    const startedAt = performance.now()
    setBusy(true)
    setError('')
    let succeeded = false
    try {
      await onConfirm()
      succeeded = true
    } catch {
      setError(
        hardDelete
          ? 'Could not permanently delete this user. Please try again.'
          : restoring
            ? 'Could not restore this user. Please try again.'
            : 'Could not delete this user. Please try again.',
      )
    }
    const remaining = Math.max(0, 300 - (performance.now() - startedAt))
    if (remaining) await new Promise((resolve) => window.setTimeout(resolve, remaining))
    setBusy(false)
    if (succeeded) dialog.current?.close()
  }

  return (
    <dialog
      {...(busy ? {} : backdropDismiss)}
      ref={dialog}
      className="scanner-dialog scanner-edit-dialog"
      onClose={onClose}
      onCancel={(event) => {
        if (busy) event.preventDefault()
      }}
      aria-labelledby="user-action-title"
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="user-action-title">{title}</h2>
          <p className="scanner-edit-note">
            {hardDelete
              ? 'This permanently removes the user and cannot be undone.'
              : restoring
                ? 'Return this user to the active directory.'
                : 'This moves the user to the deleted users list.'}
          </p>
        </div>
        <button
          type="button"
          aria-label="Close user action dialog"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <p className="scanner-delete-message">
        {hardDelete ? 'Permanently delete' : restoring ? 'Restore' : 'Delete'}{' '}
        <strong>{user.name}</strong> (@{user.username})?
      </p>
      {error && (
        <p className="scanner-status-error" role="alert">
          {error}
        </p>
      )}
      <div className="scanner-edit-actions">
        <button
          type="button"
          className="details-button"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          Cancel
        </button>
        <button
          type="button"
          className={restoring ? 'scanner-save-button' : 'scanner-danger-button'}
          disabled={busy}
          onClick={() => void confirm()}
        >
          {busy && <span className="scanner-button-spinner" aria-hidden="true" />}
          {busy
            ? restoring
              ? 'Restoring…'
              : 'Deleting…'
            : buttonLabel}
        </button>
      </div>
    </dialog>
  )
}
