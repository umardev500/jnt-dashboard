import { useEffect, useRef, useState } from 'react'
import { ArrowUpTrayIcon, XMarkIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import type { UserImportResult } from '../types/user-import'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

const MINIMUM_IMPORT_LOADING_MS = 250

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const input = text.replace(/^\uFEFF/, '')

  for (let index = 0; index < input.length; index++) {
    const char = input[index]

    if (char === '"') {
      if (quoted && input[index + 1] === '"') {
        field += '"'
        index++
      } else {
        quoted = !quoted
      }
    } else if (!quoted && char === ',') {
      row.push(field)
      field = ''
    } else if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && input[index + 1] === '\n') index++
      row.push(field)
      if (row.some((value) => value.trim())) rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }

  if (quoted) throw new Error('The CSV contains an unclosed quoted field.')

  row.push(field)
  if (row.some((value) => value.trim())) rows.push(row)

  return rows
}

function readCsvRowCount(text: string): number {
  const parsed = parseCsv(text)

  if (parsed.length < 2) {
    throw new Error('The CSV needs a header and at least one user.')
  }

  const headers = parsed[0].map((header) =>
    header.trim().toLowerCase().replace(/\s+/g, '_'),
  )
  if (!['name', 'username', 'email'].every((key) => headers.includes(key))) {
    throw new Error('Required columns are name, username, and email.')
  }

  // Keep row validation on the server so skipped rows include the API's reasons.
  return parsed.length - 1
}

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

export function UserCsvImport({
  onClose,
  onImport,
}: {
  onClose: () => void
  onImport: (file: File) => Promise<UserImportResult>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef(0)
  const backdropDismiss = useDialogBackdropDismiss()
  const [file, setFile] = useState<File | null>(null)
  const [fileName, setFileName] = useState('')
  const [rowCount, setRowCount] = useState(0)
  const [result, setResult] = useState<UserImportResult | null>(null)
  const [error, setError] = useState('')
  const [importing, setImporting] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function loadFile(nextFile?: File) {
    const currentRequest = ++request.current
    setFile(null)
    setFileName(nextFile?.name ?? '')
    setRowCount(0)
    setResult(null)
    setError('')

    if (!nextFile) return

    if (!nextFile.name.toLowerCase().endsWith('.csv')) {
      setError('Choose a CSV file.')
      return
    }

    try {
      const count = readCsvRowCount(await nextFile.text())
      if (currentRequest !== request.current) return
      setFile(nextFile)
      setRowCount(count)
    } catch (loadError) {
      if (currentRequest !== request.current) return
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Unable to read the CSV file.',
      )
    }
  }

  async function submitImport() {
    if (!file || importing) return

    const startedAt = performance.now()
    setImporting(true)
    setError('')

    try {
      const importResult = await onImport(file)
      const remainingLoadingTime = Math.max(
        0,
        MINIMUM_IMPORT_LOADING_MS - (performance.now() - startedAt),
      )
      if (remainingLoadingTime > 0) await wait(remainingLoadingTime)

      setResult(importResult)
      toast.success(
        `${importResult.summary.created_count} users imported${
          importResult.summary.skipped_count
            ? ` · ${importResult.summary.skipped_count} skipped`
            : ''
        }`,
      )
    } catch (importError) {
      const remainingLoadingTime = Math.max(
        0,
        MINIMUM_IMPORT_LOADING_MS - (performance.now() - startedAt),
      )
      if (remainingLoadingTime > 0) await wait(remainingLoadingTime)

      const message =
        importError instanceof Error
          ? importError.message
          : 'Failed to import users.'
      setError(message)
      toast.error(message)
    } finally {
      setImporting(false)
    }
  }

  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      className="user-form-preview user-csv-dialog"
      onClose={onClose}
      aria-labelledby="csv-import-title"
    >
      <div className="user-form-dialog-header">
        <div>
          <h2 id="csv-import-title">Import users</h2>
          <p className="user-form-description">
            Review a CSV file and import its valid user rows.
          </p>
        </div>
        <button
          className="user-form-close"
          aria-label="Close import"
          disabled={importing}
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>

      <div className="user-form-body">
        {!result && (
          <>
            <label
              className="user-csv-file"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                if (!importing) void loadFile(event.dataTransfer.files[0])
              }}
            >
              <ArrowUpTrayIcon aria-hidden="true" />
              <strong>{fileName || 'Choose or drop a CSV file'}</strong>
              <span>CSV files only</span>
              <input
                type="file"
                accept=".csv,text/csv"
                disabled={importing}
                onChange={(event) => void loadFile(event.target.files?.[0])}
              />
            </label>

            <p className="user-form-description user-csv-help">
              Required columns: name, username, and email. Optional columns:
              phone, job_title, bio, and roles. Separate role names with
              semicolons.
            </p>

            {rowCount > 0 && (
              <div className="user-csv-preview user-csv-ready" role="status">
                <strong>{rowCount} rows ready to import</strong>
                <span>
                  The server will report any rows it cannot create and why.
                </span>
              </div>
            )}
          </>
        )}

        {error && (
          <p className="user-csv-error" role="alert">
            {error}
          </p>
        )}

        {result && (
          <div className="user-csv-result">
            <div className="user-csv-summary" aria-label="Import summary">
              <div>
                <strong>{result.summary.total_rows}</strong>
                <span>Total rows</span>
              </div>
              <div>
                <strong>{result.summary.created_count}</strong>
                <span>Created</span>
              </div>
              <div>
                <strong>{result.summary.skipped_count}</strong>
                <span>Skipped</span>
              </div>
            </div>

            {result.items.length > 0 && (
              <section className="user-csv-result-section">
                <h3>Created users</h3>
                <p className="user-form-description">
                  Save temporary passwords before closing. They will not be
                  shown again.
                </p>
                <div className="user-csv-preview-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Username</th>
                        <th>Temporary password</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.items.map((user) => (
                        <tr key={user.id}>
                          <td>{user.name}</td>
                          <td>{user.username}</td>
                          <td>
                            <code>{user.temporary_password}</code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {result.skipped.length > 0 && (
              <section className="user-csv-result-section">
                <h3>Skipped rows</h3>
                <div className="user-csv-preview-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Row</th>
                        <th>User</th>
                        <th>Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.skipped.map((skipped) => (
                        <tr key={`${skipped.row_number}-${skipped.username}`}>
                          <td>{skipped.row_number}</td>
                          <td>{skipped.username || skipped.email || '—'}</td>
                          <td>{skipped.reasons.join(', ')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}

        <div className="user-form-actions">
          {result ? (
            <button
              className="user-form-primary"
              onClick={() => dialog.current?.close()}
            >
              Done
            </button>
          ) : (
            <>
              <button
                className="user-form-secondary"
                disabled={importing}
                onClick={() => dialog.current?.close()}
              >
                Cancel
              </button>
              <button
                className="user-form-primary"
                disabled={!file || importing}
                onClick={() => void submitImport()}
              >
                {importing && (
                  <span className="scanner-button-spinner" aria-hidden="true" />
                )}
                {importing ? 'Importing' : `Import ${rowCount || ''} users`}
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
