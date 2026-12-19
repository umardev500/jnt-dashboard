import { useEffect, useRef, useState } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { scannerStatuses } from '../types/scanner'
import type { Scanner } from '../types/scanner'
import { statusLabel } from './scanner-details'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

export function ScannerEditDialog({
  scanner,
  deleting,
  onSave,
  onDelete,
  onClose,
}: {
  scanner: Scanner
  deleting: boolean
  onSave: (scanner: Scanner) => void
  onDelete: () => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [draft, setDraft] = useState(scanner)
  function handleStatusChange(value: string) {
    const status = scannerStatuses.find((option) => option === value)
    if (status === undefined) return
    setDraft((current) => ({ ...current, status }))
  }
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
            {deleting ? 'Delete scanner' : 'Edit scanner'}
          </h2>
          <p className="scanner-edit-note">
            Changes apply to this page preview only.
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
            Remove <strong>{scanner.name}</strong> from the inventory preview?
          </p>
          <div className="scanner-edit-actions">
            <button
              className="details-button"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button className="scanner-danger-button" onClick={onDelete}>
              Delete scanner
            </button>
          </div>
        </>
      ) : (
        <form
          className="scanner-edit-form"
          onSubmit={(event) => {
            event.preventDefault()
            onSave(draft)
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
                  value={draft[key]}
                  onChange={(event) =>
                    setDraft({ ...draft, [key]: event.target.value })
                  }
                />
              </label>
            ))}
            <label>
              <span>Status</span>
              <select
                value={draft.status}
                onChange={(event) => handleStatusChange(event.target.value)}
              >
                {scannerStatuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabel(status)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="scanner-edit-actions">
            <button
              type="button"
              className="details-button"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button type="submit" className="scanner-save-button">
              Save changes
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}
