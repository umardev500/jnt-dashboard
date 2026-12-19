import { useEffect, useRef } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import type { Scanner } from '../types/scanner'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

export function statusLabel(status: string) {
  return status
    .replaceAll('_', ' ')
    .replace(/^./, (letter) => letter.toUpperCase())
}

export function ScannerStatusBadge({ status }: { status: string }) {
  const tone =
    status === 'available'
      ? 'returned'
      : status === 'in_use'
        ? 'active'
        : status === 'broken'
          ? 'broken'
          : 'maintenance'
  return (
    <span className={`status ${tone}`}>
      <i />
      {statusLabel(status)}
    </span>
  )
}

export function ScannerDetails({
  scanner,
  onClose,
}: {
  scanner: Scanner
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  const details = [
    ['Asset tag', scanner.asset_tag],
    ['Model', scanner.model],
    ['Serial number', scanner.serial_number],
    ['Android ID', scanner.android_id],
    ['Manufacturer', scanner.manufacturer],
    ['Brand', scanner.brand],
    ['Device', scanner.device],
    ['Product', scanner.product],
    ['Android version', scanner.android_version],
    ['SDK version', scanner.sdk_int || null],
    ['Last used by', scanner.last_used_by?.name],
  ]
  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      className="scanner-dialog"
      onClose={onClose}
      aria-labelledby="scanner-detail-title"
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="scanner-detail-title">{scanner.name}</h2>
          <ScannerStatusBadge status={scanner.status} />
        </div>
        <button
          aria-label="Close details"
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <dl className="scanner-detail-list">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </dialog>
  )
}
