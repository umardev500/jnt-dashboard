import { useEffect, useRef, useState } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import type { Scanner } from '../types/scanner'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

export function ScannerEditDialog({
  scanner,
  deleting,
  restoring = false,
  hardDeleting = false,
  onSave,
  onDelete,
  onClose,
}: {
  scanner: Scanner
  deleting: boolean
  restoring?: boolean
  hardDeleting?: boolean
  onSave: (scanner: Scanner) => Promise<void>
  onDelete: () => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [draft, setDraft] = useState(scanner)
  const [deleteError, setDeleteError] = useState('')
  const [deletingNow, setDeletingNow] = useState(false)
  const [savingNow, setSavingNow] = useState(false)
  const [saveError, setSaveError] = useState('')
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      className="scanner-dialog scanner-edit-dialog"
      onClose={onClose}
      aria-labelledby="scanner-edit-title"
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="scanner-edit-title">
            {hardDeleting
              ? 'Permanently delete scanner'
              : deleting
                ? 'Delete scanner'
                : restoring
                  ? 'Restore scanner'
                  : 'Edit scanner'}
          </h2>
          <p className="scanner-edit-note">
            {hardDeleting
              ? 'This permanently removes the scanner and cannot be undone.'
              : 'Update scanner details.'}
          </p>
        </div>
        <button
          aria-label="Close dialog"
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      {deleting ? (
        <>
          <p className="scanner-delete-message">
            {hardDeleting
              ? 'Permanently delete'
              : restoring
                ? 'Restore'
                : 'Remove'}{' '}
            <strong>{scanner.name}</strong>{' '}
            {hardDeleting
              ? 'from the system?'
              : restoring
                ? 'to the active inventory?'
                : 'from the inventory?'}
          </p>
          {deleteError && <p role="alert">{deleteError}</p>}
          <div className="scanner-edit-actions">
            <button
              className="details-button"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button
              type="button"
              className={
                restoring ? 'scanner-save-button' : 'scanner-danger-button'
              }
              disabled={deletingNow}
              onClick={async () => {
                setDeletingNow(true)
                setDeleteError('')
                try {
                  await onDelete()
                } catch {
                  setDeleteError(
                    hardDeleting
                      ? 'Could not permanently delete this scanner. Please try again.'
                      : restoring
                        ? 'Could not restore this scanner. Please try again.'
                        : 'Could not delete this scanner. Please try again.',
                  )
                } finally {
                  setDeletingNow(false)
                }
              }}
            >
              {deletingNow && (
                <span className="scanner-button-spinner" aria-hidden="true" />
              )}
              {deletingNow
                ? restoring
                  ? 'Restoring…'
                  : 'Deleting…'
                : hardDeleting
                  ? 'Permanently delete'
                  : restoring
                    ? 'Restore scanner'
                    : 'Delete scanner'}
            </button>
          </div>
        </>
      ) : (
        <form
          className="scanner-edit-form"
          onSubmit={(event) => {
            event.preventDefault()
            setSavingNow(true)
            setSaveError('')
            const startedAt = performance.now()
            void (async () => {
              let saved = false
              try {
                await onSave(draft)
                saved = true
              } catch {
                setSaveError(
                  'Could not save scanner changes. Please try again.',
                )
              }
              const remaining = Math.max(
                0,
                300 - (performance.now() - startedAt),
              )
              window.setTimeout(() => {
                setSavingNow(false)
                if (saved) dialog.current?.close()
              }, remaining)
            })()
          }}
        >
          <div className="scanner-edit-grid">
            {(
              [
                ['name', 'Scanner name'],
                ['asset_tag', 'Asset tag'],
                ['model', 'Model'],
                ['serial_number', 'Serial number'],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                <span>{label}</span>
                <input
                  required
                  disabled={savingNow}
                  value={draft[key]}
                  onChange={(event) =>
                    setDraft({ ...draft, [key]: event.target.value })
                  }
                />
              </label>
            ))}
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
              disabled={savingNow}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="scanner-save-button"
              disabled={savingNow}
            >
              {savingNow && (
                <span className="scanner-button-spinner" aria-hidden="true" />
              )}
              {savingNow ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}
