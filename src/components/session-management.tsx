import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import type { SortingState } from '@tanstack/react-table'
import {
  ArrowPathIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  PowerIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import type { LoginSession, LoginSessionResponse } from '../types/session'
import { forceLogoutSession } from '../server/sessions'
import { EmptyStateArt } from './empty-state-art'
import { PaginationControls } from './pagination-controls'
import { TableHeader } from './table-header'
import { TableIdentity } from './table-identity'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'
import { useDebouncedSearch } from './use-debounced-search'
import { useMinimumLoading } from './use-minimum-loading'

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
})
const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Asia/Jakarta',
})

function SessionDate({ value }: { value: string }) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return <span>—</span>

  return (
    <time className="session-date" dateTime={value}>
      <span>{dateFormatter.format(date)}</span>
      <small>{timeFormatter.format(date)}</small>
    </time>
  )
}

function getDevicePresentation(userAgent?: string | null) {
  const value = userAgent?.toLowerCase() ?? ''

  if (/vscode|visual studio code/.test(value)) {
    return { label: 'VS Code client', emoji: '💻' }
  }
  if (/node(?:\.js)?\b/.test(value)) {
    return { label: 'Node.js', emoji: '🟩' }
  }
  if (/iphone|ipad|ipod|\bios\b/.test(value)) {
    return { label: 'iOS', emoji: '📱' }
  }
  if (/android/.test(value)) {
    return { label: 'Android', emoji: '🤖' }
  }
  if (/windows/.test(value)) {
    return { label: 'Windows', emoji: '🪟' }
  }
  if (/linux|ubuntu|debian|fedora/.test(value)) {
    return { label: 'Linux', emoji: '🐧' }
  }
  if (/macintosh|mac os|macos|darwin|apple/.test(value)) {
    return { label: 'Apple device', emoji: '🍎' }
  }
  if (value) {
    return { label: 'Other device', emoji: '🖥️' }
  }

  return { label: 'Unknown device', emoji: '❔' }
}

const column = createColumnHelper<LoginSession>()

export function SessionManagementView({
  data,
  userId,
  onUserChange,
  active,
  onActiveChange,
  searchQuery,
  onSearchChange,
  limit,
  onLimitChange,
  page,
  hasPrevious,
  onNextPage,
  onPreviousPage,
  onRefresh,
  isFetching,
}: {
  data: LoginSessionResponse
  userId?: number
  onUserChange: (userId: number | undefined) => void
  active?: boolean
  onActiveChange: (active: boolean | undefined) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  limit: number
  onLimitChange: (limit: number) => void
  page: number
  hasPrevious: boolean
  onNextPage: () => void
  onPreviousPage: () => void
  onRefresh: () => Promise<unknown> | void
  isFetching: boolean
}) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [pendingLogoutSession, setPendingLogoutSession] =
    useState<LoginSession | null>(null)
  const showRefreshSpinner = useMinimumLoading(isFetching)
  const [query, setQuery] = useDebouncedSearch(searchQuery, onSearchChange)
  const statusFilter =
    active === undefined ? 'all' : active ? 'active' : 'ended'

  const columns = useMemo(
    () => [
      column.accessor((session) => session.user.name, {
        id: 'user',
        header: 'User',
        cell: ({ row }) => (
          <TableIdentity
            kind="user"
            title={row.original.user.name}
            subtitle={`@${row.original.user.username} · User #${row.original.user_id}`}
          />
        ),
      }),
      column.accessor('active', {
        header: 'Status',
        cell: ({ row }) => (
          <span
            className={`status ${row.original.active ? 'active' : 'returned'}`}
            title={
              [row.original.logout_reason, row.original.logged_out_at]
                .filter(Boolean)
                .join(' · ') || undefined
            }
          >
            <i />
            {row.original.active ? 'Active' : 'Ended'}
          </span>
        ),
      }),
      column.accessor('logged_in_at', {
        header: 'Signed in',
        cell: ({ getValue }) => <SessionDate value={getValue()} />,
      }),
      column.accessor('expires_at', {
        header: 'Expires',
        cell: ({ getValue }) => <SessionDate value={getValue()} />,
      }),
      column.accessor((session) => session.ip_address ?? '', {
        id: 'ip_address',
        header: 'IP address',
        cell: ({ row }) => (
          <span className="session-ip">{row.original.ip_address || '—'}</span>
        ),
      }),
      column.accessor((session) => session.user_agent ?? '', {
        id: 'user_agent',
        header: 'Device',
        cell: ({ row }) => {
          const device = getDevicePresentation(row.original.user_agent)

          return (
            <span
              className="session-device"
              title={row.original.user_agent || device.label}
            >
              <span className="session-device-icon" aria-hidden="true">
                {device.emoji}
              </span>
              <span className="session-user-agent">{device.label}</span>
            </span>
          )
        },
      }),
      column.display({
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const session = row.original

          if (!session.active) {
            return (
              <span
                className="session-no-action"
                role="img"
                aria-label="No action needed; this session has ended"
                title={
                  session.logout_reason || 'This session has already ended'
                }
              >
                <CheckCircleIcon aria-hidden="true" />
              </span>
            )
          }

          return (
            <button
              type="button"
              className="session-force-logout"
              disabled={isFetching}
              aria-label={`Force logout ${session.user.name}'s session`}
              title="Force logout session"
              onClick={() => setPendingLogoutSession(session)}
            >
              <PowerIcon aria-hidden="true" />
            </button>
          )
        },
      }),
    ],
    [isFetching],
  )

  const table = useReactTable({
    data: data.items,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getRowId: (session) => session.session_id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  return (
    <section
      className="panel activity-panel user-directory-panel session-management-panel"
      aria-label="Login sessions"
    >
      <div className="panel-header history-panel-header">
        <div className="history-records-heading">
          <div>
            <h2>Sessions</h2>
            <p>{data.items.length} loaded · Asia/Jakarta</p>
          </div>
          <button
            type="button"
            className="refresh-button"
            aria-label={
              showRefreshSpinner ? 'Refreshing sessions' : 'Refresh sessions'
            }
            title="Refresh sessions"
            disabled={showRefreshSpinner}
            onClick={() => void onRefresh()}
          >
            {showRefreshSpinner ? (
              <span className="activity-refresh-spinner" aria-hidden="true" />
            ) : (
              <ArrowPathIcon aria-hidden="true" />
            )}
            {showRefreshSpinner ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="activity-toolbar session-management-toolbar">
        <div
          className="activity-filters"
          aria-label="Filter sessions by status"
        >
          {(['all', 'active', 'ended'] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={statusFilter === value ? 'filter-selected' : ''}
              aria-pressed={statusFilter === value}
              onClick={() =>
                onActiveChange(value === 'all' ? undefined : value === 'active')
              }
            >
              {value === 'all'
                ? 'All sessions'
                : value === 'active'
                  ? 'Active'
                  : 'Ended'}
            </button>
          ))}
        </div>
        <label className="search-input session-search-input">
          <MagnifyingGlassIcon aria-hidden="true" />
          <input
            value={query}
            onClick={(event) => event.currentTarget.select()}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search users"
            aria-label="Search sessions by user"
          />
        </label>
      </div>
      {userId !== undefined && (
        <div className="session-user-scope">
          <span>Filtered to user #{userId}</span>
          <button type="button" onClick={() => onUserChange(undefined)}>
            Clear user filter
          </button>
        </div>
      )}

      <div className="table-scroll session-table-scroll">
        <table>
          <TableHeader table={table} />
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {table.getRowModel().rows.length === 0 && (
          <div className="activity-empty-state" role="status">
            <EmptyStateArt />
            <h3>No sessions found</h3>
            <p>
              {userId === undefined
                ? 'There are no login sessions to show.'
                : 'This user has no login sessions.'}
            </p>
          </div>
        )}
      </div>

      <div className="pagination">
        <span>{data.items.length} sessions loaded</span>
        <PaginationControls
          page={page}
          pageSize={limit}
          pageSizes={[10, 20, 50, 100]}
          onPageSizeChange={onLimitChange}
          onPrevious={onPreviousPage}
          onNext={onNextPage}
          canPrevious={hasPrevious && !isFetching}
          canNext={data.meta.has_more && data.items.length > 0 && !isFetching}
        />
      </div>
      {pendingLogoutSession && (
        <SessionLogoutDialog
          session={pendingLogoutSession}
          onClose={() => setPendingLogoutSession(null)}
          onConfirm={async (session) => {
            await forceLogoutSession({
              data: {
                userId: session.user_id,
                sessionId: session.session_id,
              },
            })
            toast.success(`${session.user.name}'s session was logged out`)

            try {
              await onRefresh()
            } catch {
              toast.error('Session ended, but the table could not refresh')
            }
          }}
        />
      )}
    </section>
  )
}

function SessionLogoutDialog({
  session,
  onClose,
  onConfirm,
}: {
  session: LoginSession
  onClose: () => void
  onConfirm: (session: LoginSession) => Promise<void>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const device = getDevicePresentation(session.user_agent)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function confirmLogout() {
    const startedAt = performance.now()
    let succeeded = false
    setBusy(true)
    setError('')

    try {
      await onConfirm(session)
      succeeded = true
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not force logout this session. Please try again.',
      )
    }

    const remainingTime = Math.max(0, 250 - (performance.now() - startedAt))
    if (remainingTime > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, remainingTime))
    }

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
      aria-labelledby="session-logout-title"
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="session-logout-title">Force logout session?</h2>
          <p className="scanner-edit-note">
            The user will need to sign in again on this device.
          </p>
        </div>
        <button
          type="button"
          aria-label="Close force logout confirmation"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <p className="scanner-delete-message">
        End <strong>{session.user.name}</strong>’s session from{' '}
        <strong>{device.label}</strong>
        {session.ip_address ? ` (${session.ip_address})` : ''}?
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
          className="scanner-danger-button session-logout-confirm-button"
          disabled={busy}
          onClick={() => void confirmLogout()}
        >
          {busy && (
            <span className="scanner-button-spinner" aria-hidden="true" />
          )}
          {busy ? 'Logging out…' : 'Force logout'}
        </button>
      </div>
    </dialog>
  )
}
