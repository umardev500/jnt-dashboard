import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import type { SortingState } from '@tanstack/react-table'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpDownIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  EyeIcon,
  ArrowUpTrayIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { DirectoryUser, UserResponse } from '../types/user'
import { TableIdentity } from './table-identity'
import { UserFormPreview } from './user-form-preview'
import { UserCsvImport } from './user-csv-import'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

function UserDetails({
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
  const details = [
    ['Username', user.username],
    ['Email', user.email],
    ['Age', user.age],
    ['Phone', user.phone],
    ['Job title', user.job_title],
    ['Bio', user.bio],
  ]
  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      className="scanner-dialog"
      onClose={onClose}
      aria-labelledby="user-detail-title"
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="user-detail-title">{user.name}</h2>
          <span className="user-handle">@{user.username}</span>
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
        <div>
          <dt>Roles</dt>
          <dd className="user-roles">
            {user.roles.length
              ? user.roles.map((role) => (
                  <span
                    className="role-badge"
                    key={role.id}
                    title={role.description}
                  >
                    {role.name}
                  </span>
                ))
              : '—'}
          </dd>
        </div>
      </dl>
    </dialog>
  )
}

const column = createColumnHelper<DirectoryUser>()

export function UserDirectoryView({ data }: { data: UserResponse }) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [importedUsers, setImportedUsers] = useState<DirectoryUser[]>([])
  const nextImportedId = useRef(-1)
  const users = useMemo(
    () => [...importedUsers, ...data.items],
    [data.items, importedUsers],
  )
  const roles = Array.from(
    new Map(
      data.items.flatMap((user) =>
        user.roles.map((role) => [role.id, role] as const),
      ),
    ).values(),
  )
  const [query, setQuery] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const [selected, setSelected] = useState<DirectoryUser | null>(null)
  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'User',
        cell: ({ row }) => (
          <TableIdentity
            kind="user"
            title={row.original.name}
            subtitle={`@${row.original.username}`}
          />
        ),
      }),
      column.accessor('email', { header: 'Email' }),
      column.accessor(
        (user) => user.roles.map((role) => role.name).join(', '),
        {
          id: 'roles',
          header: 'Roles',
          cell: ({ row }) => (
            <div className="user-roles">
              {row.original.roles.length ? (
                row.original.roles.map((role) => (
                  <span key={role.id} className="role-badge">
                    {role.name}
                  </span>
                ))
              ) : (
                <small>—</small>
              )}
            </div>
          ),
        },
      ),
      column.accessor('job_title', {
        header: 'Job title',
        cell: ({ getValue }) => getValue() || '—',
      }),
      column.display({
        id: 'details',
        header: 'Details',
        cell: ({ row }) => (
          <button
            className="details-button"
            onClick={() => setSelected(row.original)}
            aria-label={`View ${row.original.name}`}
          >
            <EyeIcon aria-hidden="true" />
            View
          </button>
        ),
      }),
    ],
    [],
  )
  const table = useReactTable({
    data: users,
    columns,
    state: { sorting, globalFilter: query },
    onSortingChange: setSorting,
    onGlobalFilterChange: setQuery,
    globalFilterFn: (row, _columnId, value: string) =>
      [
        row.original.name,
        row.original.username,
        row.original.email,
        row.original.job_title,
        ...row.original.roles.map((role) => role.name),
      ].some((field) =>
        field.toLowerCase().includes(value.toLowerCase().trim()),
      ),
    getRowId: (user) => String(user.id),
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })
  const { pageIndex } = table.getState().pagination
  return (
    <section
      className="panel activity-panel user-directory-panel"
      aria-label="User directory"
    >
      <div className="activity-toolbar user-directory-toolbar">
        <div className="search-input">
          <MagnifyingGlassIcon />
          <input
            placeholder="Search users"
            aria-label="Search users"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              className="user-search-clear"
              aria-label="Clear search"
              onClick={() => setQuery('')}
            >
              <XMarkIcon />
            </button>
          )}
        </div>
        <div className="user-toolbar-actions">
          <button className="activity-link" onClick={() => setShowImport(true)}>
            <ArrowUpTrayIcon aria-hidden="true" /> Import CSV
          </button>
          <button
            className="activity-link"
            onClick={() => setShowAddForm(true)}
          >
            Add user <PlusIcon aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={
                      header.column.getCanSort()
                        ? header.column.getIsSorted() === 'asc'
                          ? 'ascending'
                          : header.column.getIsSorted() === 'desc'
                            ? 'descending'
                            : 'none'
                        : undefined
                    }
                  >
                    {header.column.getCanSort() ? (
                      <button
                        className="table-sort"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        {header.column.getIsSorted() === 'asc' ? (
                          <ChevronUpIcon />
                        ) : header.column.getIsSorted() === 'desc' ? (
                          <ChevronDownIcon />
                        ) : (
                          <ChevronUpDownIcon />
                        )}
                      </button>
                    ) : (
                      flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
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
          <div className="user-table-empty">
            <strong>No users found</strong>
            <span>
              {query
                ? 'Try a different search.'
                : 'The directory is currently empty.'}
            </span>
            {query && (
              <button type="button" onClick={() => setQuery('')}>
                Clear search
              </button>
            )}
          </div>
        )}
      </div>
      <div className="pagination">
        <span>
          {table.getFilteredRowModel().rows.length
            ? `${pageIndex * table.getState().pagination.pageSize + 1}–${Math.min((pageIndex + 1) * table.getState().pagination.pageSize, table.getFilteredRowModel().rows.length)} of ${table.getFilteredRowModel().rows.length} users`
            : '0 users'}
          {data.pagination.has_more ? ' · More available from API' : ''}
        </span>
        <div className="pagination-controls">
          <label className="user-page-size">
            Rows
            <select
              value={table.getState().pagination.pageSize}
              onChange={(event) =>
                table.setPageSize(Number(event.target.value))
              }
            >
              {[10, 20, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <span className="page-number">
            Page {pageIndex + 1} of {Math.max(1, table.getPageCount())}
          </span>
          <button
            aria-label="Previous page"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <ChevronLeftIcon />
          </button>
          <button
            aria-label="Next page"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <ChevronRightIcon />
          </button>
        </div>
      </div>
      {selected && (
        <UserDetails user={selected} onClose={() => setSelected(null)} />
      )}
      {showAddForm && (
        <UserFormPreview roles={roles} onClose={() => setShowAddForm(false)} />
      )}
      {showImport && (
        <UserCsvImport
          onClose={() => setShowImport(false)}
          onImport={(rows) => {
            const imported = rows.map((row) => ({
              ...row,
              id: nextImportedId.current--,
            }))
            setImportedUsers((current) => [...imported, ...current])
            setQuery('')
            table.setPageIndex(0)
          }}
        />
      )}
    </section>
  )
}
