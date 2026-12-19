import { useEffect, useRef, useState } from 'react'
import { ArrowUpTrayIcon, XMarkIcon } from '@heroicons/react/24/outline'
import type { DirectoryUser } from '../types/user'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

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

type CsvUser = Omit<DirectoryUser, 'id' | 'roles'> & { roleNames: string[] }

function readUsers(text: string): CsvUser[] {
  const parsed = parseCsv(text)
  if (parsed.length < 2)
    throw new Error('The CSV needs a header and at least one user.')
  const [headers, ...rows] = parsed
  const keys = headers.map((header) =>
    header.trim().toLowerCase().replace(/\s+/g, '_'),
  )
  if (!['name', 'username', 'email'].every((key) => keys.includes(key))) {
    throw new Error('Required columns are name, username, and email.')
  }
  return rows.map((row, index) => {
    const get = (key: string) => (row[keys.indexOf(key)] ?? '').trim()
    if (
      !get('name') ||
      !get('username') ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get('email'))
    ) {
      throw new Error(
        `Check the name, username, and email on row ${index + 2}.`,
      )
    }
    return {
      name: get('name'),
      username: get('username'),
      email: get('email'),
      phone: get('phone'),
      job_title: get('job_title'),
      bio: get('bio'),
      age: null,
      roleNames: get('roles')
        .split(';')
        .map((role) => role.trim())
        .filter(Boolean),
    }
  })
}

export function UserCsvImport({
  onClose,
  onImport,
}: {
  onClose: () => void
  onImport: (users: Omit<DirectoryUser, 'id'>[]) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [fileName, setFileName] = useState('')
  const [users, setUsers] = useState<CsvUser[]>([])
  const [error, setError] = useState('')
  const request = useRef(0)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function loadFile(file?: File) {
    const current = ++request.current
    setUsers([])
    setError('')
    setFileName(file?.name ?? '')
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Choose a CSV file.')
      return
    }
    try {
      const parsed = readUsers(await file.text())
      if (current === request.current) setUsers(parsed)
    } catch (err) {
      if (current === request.current)
        setError(err instanceof Error ? err.message : 'Unable to read the CSV.')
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
            Preview a CSV file in the directory.
          </p>
        </div>
        <button
          className="user-form-close"
          aria-label="Close import"
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <div className="user-form-body">
        <label
          className="user-csv-file"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            void loadFile(event.dataTransfer.files[0])
          }}
        >
          <ArrowUpTrayIcon aria-hidden="true" />
          <strong>{fileName || 'Choose or drop a CSV file'}</strong>
          <span>CSV files only</span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => void loadFile(event.target.files?.[0])}
          />
        </label>
        <p className="user-form-description user-csv-help">
          Required columns are name, username, and email. Optional columns are
          phone, job_title, bio, and roles. Separate role labels with
          semicolons.
        </p>
        {error && (
          <p className="user-csv-error" role="alert">
            {error}
          </p>
        )}
        {users.length > 0 && (
          <div className="user-csv-preview">
            <strong>Preview · {users.length} users</strong>
            <div className="user-csv-preview-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Username</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody>
                  {users.slice(0, 5).map((user, index) => (
                    <tr key={index}>
                      <td>{user.name}</td>
                      <td>{user.username}</td>
                      <td>{user.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {users.length > 5 && (
              <p className="user-form-description">Showing the first 5 rows.</p>
            )}
          </div>
        )}
        <p className="user-form-description user-csv-help">
          Imported rows are available for this page session only.
        </p>
        <div className="user-form-actions">
          <button
            className="user-form-secondary"
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button
            className="user-form-primary"
            disabled={!users.length}
            onClick={() => {
              onImport(
                users.map(({ roleNames, ...user }) => ({
                  ...user,
                  roles: roleNames.map((name, index) => ({
                    id: -index - 1,
                    name,
                    description: '',
                  })),
                })),
              )
              dialog.current?.close()
            }}
          >
            Import {users.length || ''} users
          </button>
        </div>
      </div>
    </dialog>
  )
}
