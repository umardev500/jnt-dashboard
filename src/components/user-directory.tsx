import { TableHeader } from './table-header'
import { PaginationControls } from './pagination-controls'
import { EmptyStateArt } from './empty-state-art'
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
  ArrowUpTrayIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import type { Role } from '../types/role'
import type { DirectoryUser, UserResponse } from '../types/user'
import { getRoles } from '../server/roles'
import { useMinimumLoading } from './use-minimum-loading'
import { useDebouncedSearch } from './use-debounced-search'
import { TableIdentity } from './table-identity'
import { UserFormPreview } from './user-form-preview'
import { UserRowMenu } from './user-row-menu'
import { UserEditDialog } from './user-edit-dialog'
import { UserDeleteDialog } from './user-delete-dialog'
import { UserCsvImport } from './user-csv-import'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'
import { Can } from './permission-guards'
import {
  createUser,
  deleteUser,
  hardDeleteUser,
  importUsersCsv,
  restoreUser,
  updateUser,
} from '../server/users'
import type { UserUpdateInput } from '../lib/user-update'
import type { UserAction } from './user-delete-dialog'

let cachedRoleOptions: { items: Role[]; expiresAt: number } | undefined
let roleOptionsRequest: Promise<Role[]> | undefined

function loadRoleOptions() {
  if (cachedRoleOptions && cachedRoleOptions.expiresAt > Date.now())
    return Promise.resolve(cachedRoleOptions.items)
  if (roleOptionsRequest) return roleOptionsRequest

  roleOptionsRequest = getRoles()
    .then((items) => {
      cachedRoleOptions = { items, expiresAt: Date.now() + 5 * 60 * 1000 }
      return items
    })
    .finally(() => {
      roleOptionsRequest = undefined
    })
  return roleOptionsRequest
}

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
  searchQuery,
  onSearchChange,
  roleId,
  onRoleChange,
  showDeleted,
  onShowDeletedChange,
  limit,
  onLimitChange,
  page,
  hasPrevious,
  onNextPage,
  onPreviousPage,
  onRefresh,
  onManageSessions,
  isFetching,
}: {
  data: UserResponse
  searchQuery: string
  onSearchChange: (query: string) => void
  roleId?: number
  onRoleChange: (roleId: number | undefined) => void
  showDeleted: boolean
  onShowDeletedChange: (show: boolean) => void
  limit: number
  onLimitChange: (limit: number) => void
  page: number
  hasPrevious: boolean
  onNextPage: () => void
  onPreviousPage: () => void
  onRefresh: () => Promise<unknown> | void
  onManageSessions: (userId: number) => void
  isFetching: boolean
}) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [showCsvImport, setShowCsvImport] = useState(false)
  const [roles, setRoles] = useState<Role[]>([])
  const [rolesLoading, setRolesLoading] = useState(true)
  const [rolesLoadFailed, setRolesLoadFailed] = useState(false)
  const [selectedRole, setSelectedRole] = useState(roleId?.toString() ?? '')
  const [query, setQuery] = useDebouncedSearch(searchQuery, onSearchChange)
  const [userRows, setUserRows] = useState(data.items)
  const showLoading = useMinimumLoading(isFetching)
  const users = userRows
  useEffect(() => {
    setUserRows(data.items)
  }, [data.items])
  useEffect(() => {
    setSelectedRole(roleId?.toString() ?? '')
  }, [roleId])
  useEffect(() => {
    let active = true
    void loadRoleOptions()
      .then((items) => {
        if (active) setRoles(items)
      })
      .catch(() => {
        if (active) setRolesLoadFailed(true)
      })
      .finally(() => {
        if (active) setRolesLoading(false)
      })
    return () => {
      active = false
    }
  }, [])
  const [sorting, setSorting] = useState<SortingState>([])
  const [selected, setSelected] = useState<DirectoryUser | null>(null)
  const [editing, setEditing] = useState<DirectoryUser | null>(null)
  const [pendingAction, setPendingAction] = useState<{
    user: DirectoryUser
    action: UserAction
  } | null>(null)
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
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="scanner-row-actions">
            <Can
              I="users.update"
              mode="disable"
              tooltip="Requires users.update"
            >
              <button
                type="button"
                className="scanner-action-icon edit"
                onClick={() => setEditing(row.original)}
                aria-label={`Edit ${row.original.name}`}
                title="Edit user"
              >
                <PencilSquareIcon aria-hidden="true" />
              </button>
            </Can>
            <Can
              I="users.delete"
              mode="disable"
              tooltip="Requires users.delete"
            >
              <button
                type="button"
                className={`scanner-action-icon ${showDeleted ? 'edit' : 'danger'}`}
                onClick={() =>
                  setPendingAction({
                    user: row.original,
                    action: showDeleted ? 'restore' : 'delete',
                  })
                }
                aria-label={`${showDeleted ? 'Restore' : 'Delete'} ${row.original.name}`}
                title={showDeleted ? 'Restore user' : 'Delete user'}
              >
                {showDeleted ? (
                  <ArrowPathIcon aria-hidden="true" />
                ) : (
                  <TrashIcon aria-hidden="true" />
                )}
              </button>
            </Can>
            <UserRowMenu
              user={row.original}
              showDeleted={showDeleted}
              onView={() => setSelected(row.original)}
              onHardDelete={() =>
                setPendingAction({
                  user: row.original,
                  action: 'hard-delete',
                })
              }
              onManageSessions={() => onManageSessions(row.original.id)}
            />
          </div>
        ),
      }),
    ],
    [showDeleted],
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
      <div className="panel-header user-directory-header">
        <div className="history-records-heading">
          <div>
            <h2>Records</h2>
            <p>{users.length} loaded</p>
          </div>
          <button
            type="button"
            className="refresh-button"
            aria-label={showLoading ? 'Refreshing users' : 'Refresh users'}
            title="Refresh users"
            disabled={isFetching}
            onClick={onRefresh}
          >
            {showLoading ? (
              <span className="activity-refresh-spinner" aria-hidden="true" />
            ) : (
              <ArrowPathIcon aria-hidden="true" />
            )}
            {showLoading ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
      </div>
      <div className="activity-toolbar user-directory-toolbar">
        <div className="user-directory-filters">
          <div className="search-input">
            <MagnifyingGlassIcon />
            <input
              placeholder="Search users"
              aria-label="Search users"
              value={query}
              onClick={(event) => event.currentTarget.select()}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <select
            className="user-role-filter"
            aria-label="Filter users by role"
            disabled={rolesLoadFailed}
            value={selectedRole}
            onChange={(event) => {
              const value = event.target.value
              setSelectedRole(value)
              onRoleChange(value ? Number(value) : undefined)
            }}
          >
            <option value="">
              {rolesLoading
                ? 'Loading roles…'
                : rolesLoadFailed
                  ? 'Roles unavailable'
                  : 'All roles'}
            </option>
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
          <label className="user-deleted-toggle">
            <input
              type="checkbox"
              checked={showDeleted}
              onChange={(event) => onShowDeletedChange(event.target.checked)}
            />
            <span>Show deleted</span>
          </label>
        </div>
        <div className="user-toolbar-actions">
          <Can I="users.create">
            <button
              type="button"
              className="activity-link"
              onClick={() => setShowCsvImport(true)}
            >
              <ArrowUpTrayIcon aria-hidden="true" /> Import CSV
            </button>
          </Can>
          <Can I="users.create">
            <button
              className="activity-link"
              onClick={() => setShowAddForm(true)}
            >
              Add user <PlusIcon aria-hidden="true" />
            </button>
          </Can>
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
          <div className="user-table-empty activity-empty-state" role="status">
            <EmptyStateArt />
            <h3>
              {query
                ? 'No users found'
                : showDeleted
                  ? 'No deleted users'
                  : 'No users yet'}
            </h3>
            <p>
              {query
                ? 'Try a different search or clear the current query.'
                : showDeleted
                  ? 'Deleted users will appear here.'
                  : 'Add a user to start building the directory.'}
            </p>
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
      {editing && (
        <UserEditDialog
          user={editing}
          roles={roles}
          onClose={() => setEditing(null)}
          onSave={async (update: UserUpdateInput) => {
            try {
              await updateUser({ data: { id: editing.id, ...update } })
              await onRefresh()
              toast.success('User updated successfully')
            } catch (error) {
              toast.error(
                error instanceof Error
                  ? error.message
                  : 'Failed to update user',
              )
              throw error
            }
          }}
        />
      )}
      {pendingAction && (
        <UserDeleteDialog
          user={pendingAction.user}
          action={pendingAction.action}
          onClose={() => setPendingAction(null)}
          onConfirm={async () => {
            const { user, action } = pendingAction
            try {
              if (action === 'restore') {
                await restoreUser({ data: { id: user.id } })
              } else if (action === 'hard-delete') {
                await hardDeleteUser({ data: { id: user.id } })
              } else {
                await deleteUser({ data: { id: user.id } })
              }
              setUserRows((current) =>
                current.filter((item) => item.id !== user.id),
              )
              toast.success(
                action === 'hard-delete'
                  ? 'User permanently deleted'
                  : action === 'restore'
                    ? 'User restored'
                    : 'User deleted',
              )
              void onRefresh()
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : 'User action failed',
              )
              throw error
            }
          }}
        />
      )}
      {showAddForm && (
        <UserFormPreview
          roles={roles}
          onClose={() => setShowAddForm(false)}
          onSave={async (user) => {
            try {
              await createUser({ data: user })
              await onRefresh()
              toast.success('User created successfully')
            } catch (error) {
              toast.error(
                error instanceof Error
                  ? error.message
                  : 'Failed to create user',
              )
              throw error
            }
          }}
        />
      )}
      {showCsvImport && (
        <UserCsvImport
          onClose={() => setShowCsvImport(false)}
          onImport={async (file) => {
            const formData = new FormData()
            formData.append('file', file, file.name)

            const result = await importUsersCsv({ data: formData })

            try {
              await onRefresh()
            } catch {
              toast.error(
                'Import succeeded, but the user list could not refresh',
              )
            }

            return result
          }}
        />
      )}
    </section>
  )
}
