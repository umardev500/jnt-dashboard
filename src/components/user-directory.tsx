import { TableHeader } from './table-header'
import { PaginationControls } from './pagination-controls'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import type { SortingState } from '@tanstack/react-table'
import {
  EyeIcon,
  ArrowUpTrayIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Role } from '../types/role'
import type { DirectoryUser, UserResponse } from '../types/user'
import { useMinimumLoading } from './use-minimum-loading'
import { useDebouncedSearch } from './use-debounced-search'
import { TableIdentity } from './table-identity'
import { UserFormPreview } from './user-form-preview'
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

export function UserDirectoryView({
  data,
  roleOptions,
  searchQuery,
  onSearchChange,
  roleId,
  onRoleChange,
  limit,
  onLimitChange,
  page,
  hasPrevious,
  onNextPage,
  onPreviousPage,
  isFetching,
}: {
  data: UserResponse
  roleOptions: Role[]
  searchQuery: string
  onSearchChange: (query: string) => void
  roleId?: number
  onRoleChange: (roleId: number | undefined) => void
  limit: number
  onLimitChange: (limit: number) => void
  page: number
  hasPrevious: boolean
  onNextPage: () => void
  onPreviousPage: () => void
  isFetching: boolean
}) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [query, setQuery] = useDebouncedSearch(searchQuery, onSearchChange)
  const showLoading = useMinimumLoading(isFetching)
  const users = data.items
  const roles = roleOptions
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
    state: { sorting, pagination: { pageIndex: page - 1, pageSize: limit } },
    onSortingChange: setSorting,
    manualPagination: true,
    getRowId: (user) => String(user.id),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })
  return (
    <section
      className="panel activity-panel user-directory-panel"
      aria-label="User directory"
    >
      <div className="activity-toolbar user-directory-toolbar">
        <div className="user-directory-filters">
          <div className="search-input">
            <MagnifyingGlassIcon />
            <input
              placeholder="Search users"
              aria-label="Search users"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {showLoading && (
              <span
                className="scanner-search-spinner"
                role="status"
                aria-label="Loading users"
              />
            )}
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
          <select
            className="user-role-filter"
            aria-label="Filter users by role"
            value={roleId ?? ''}
            onChange={(event) =>
              onRoleChange(
                event.target.value ? Number(event.target.value) : undefined,
              )
            }
          >
            <option value="">All roles</option>
            {roleId !== undefined &&
              !roles.some((role) => role.id === roleId) && (
                <option value={roleId}>Role {roleId}</option>
              )}
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
        </div>
        <div className="user-toolbar-actions">
          <button
            type="button"
            className="activity-link"
            disabled
            title="CSV import is not available yet"
            aria-label="Import CSV (not available yet)"
          >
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
          {users.length ? `${users.length} users loaded` : '0 users loaded'}
        </span>
        <PaginationControls
          page={page}
          pageSize={limit}
          pageSizes={[10, 20, 50, 100]}
          sizeClassName="user-page-size"
          onPageSizeChange={onLimitChange}
          onPrevious={onPreviousPage}
          onNext={onNextPage}
          canPrevious={hasPrevious && !isFetching}
          canNext={data.meta.has_more && users.length > 0 && !isFetching}
        />
      </div>
      {selected && (
        <UserDetails user={selected} onClose={() => setSelected(null)} />
      )}
      {showAddForm && (
        <UserFormPreview roles={roles} onClose={() => setShowAddForm(false)} />
      )}
    </section>
  )
}
