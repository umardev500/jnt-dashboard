import { useEffect, useRef, useState } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { manualScannerStatuses } from '../types/scanner'
import type {
  ManualScannerStatus,
  Scanner,
  ScannerStatusChange,
} from '../types/scanner'
import { statusLabel } from './scanner-details'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

const statusDescriptions: Record<ManualScannerStatus, string> = {
  available: 'Mark ready for checkout',
  maintenance: 'Being serviced',
  broken: 'Needs repair',
}

export function ScannerStatusDialog({
  scanner,
  onClose,
  onSave,
}: {
  scanner: Scanner
  onClose: () => void
  onSave: (change: ScannerStatusChange) => Promise<void>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [status, setStatus] = useState<ManualScannerStatus>(
    scanner.status === 'in_use' ? 'available' : scanner.status,
  )
  const [issue, setIssue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function saveStatus() {
    setSaving(true)
    setError('')
    try {
      await onSave(
        status === 'maintenance' ? { status, issue: issue.trim() } : { status },
      )
    } catch {
      setError('Could not update the scanner status. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      {...(saving ? {} : backdropDismiss)}
      ref={dialog}
      className="scanner-dialog scanner-edit-dialog scanner-status-dialog"
      onClose={onClose}
      onCancel={(event) => {
        if (saving) event.preventDefault()
      }}
      aria-labelledby="scanner-status-title"
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="scanner-status-title">Set scanner status</h2>
          <p className="scanner-edit-note">
            {scanner.name} · Currently {statusLabel(scanner.status)}
          </p>
        </div>
        <button
          aria-label="Close dialog"
          disabled={saving}
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <form
        className="scanner-edit-form"
        onSubmit={(event) => {
          event.preventDefault()
          void saveStatus()
        }}
      >
        <fieldset className="scanner-status-options" disabled={saving}>
          <legend>Choose a status</legend>
          <div className="scanner-status-options-grid">
            {manualScannerStatuses.map((option) => (
              <label
                key={option}
                className={`scanner-status-option${status === option ? ' selected' : ''}`}
              >
                <input
                  type="radio"
                  name="scanner-status"
                  value={option}
                  checked={status === option}
                  onChange={() => setStatus(option)}
                />
                <span>
                  <strong>{statusLabel(option)}</strong>
                  <small>{statusDescriptions[option]}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {status === 'maintenance' && (
          <label className="scanner-maintenance-issue">
            <span>Maintenance issue</span>
            <textarea
              required
              disabled={saving}
              value={issue}
              onChange={(event) => setIssue(event.target.value)}
              placeholder="Describe the issue with this scanner"
              rows={3}
            />
          </label>
        )}
        {error && (
          <p className="scanner-status-error" role="alert">
            {error}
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
          <button
            type="submit"
            className="scanner-save-button"
            disabled={
              saving ||
              status === scanner.status ||
              (status === 'maintenance' && !issue.trim())
            }
          >
            {saving ? 'Saving…' : 'Save status'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
