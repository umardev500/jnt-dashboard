import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from '@tanstack/react-table'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpDownIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { DirectoryUser, UserResponse } from '../types/user'
import { TableIdentity } from './table-identity'

function UserDetails({
  user,
  onClose,
}: {
  user: DirectoryUser
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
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
      ref={dialog}
      className="scanner-dialog"
      onClose={onClose}
      aria-labelledby="user-detail-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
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
            View
          </button>
        ),
      }),
    ],
    [],
  )
  const table = useReactTable({
    data: data.items,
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
    <section className="panel activity-panel">
      <div className="activity-toolbar">
        <label className="search-input">
          <MagnifyingGlassIcon />
          <input
            placeholder="Search users"
            aria-label="Search users"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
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
                        <ChevronUpDownIcon />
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
          <p className="empty">No users found.</p>
        )}
      </div>
      <div className="pagination">
        <span>
          {table.getFilteredRowModel().rows.length} users loaded
          {data.pagination.has_more ? ' · More available from API' : ''}
        </span>
        <div className="pagination-controls">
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
    </section>
  )
}
