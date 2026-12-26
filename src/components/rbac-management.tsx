import { Link, useRouter } from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  ArrowPathIcon,
  ChevronDownIcon,
  KeyIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ShieldCheckIcon,
  Squares2X2Icon,
  TrashIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { z } from 'zod'
import { useMinimumLoading } from './use-minimum-loading'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'
import { EmptyStateArt } from './empty-state-art'
import type { Feature, Permission, RbacData, Role } from '../types/rbac'
import {
  createRbacRole,
  deleteRbacRole,
  setRbacFeatureEnabled,
  setRbacRolePermissions,
  updateRbacRole,
} from '../server/rbac'

type RbacView = 'roles' | 'features' | 'permissions'
type RoleFields =
  | { mode: 'role-only'; name: string; description: string }
  | {
      mode: 'role-and-permissions'
      name: string
      description: string
      permission_ids: number[]
    }
  | { mode: 'permissions-only'; permission_ids: number[] }

const roleDetailsSchema = z.object({
  name: z.string().trim().min(1, 'Role name is required.'),
  description: z.string().trim(),
})
const permissionIdsSchema = z.array(z.number().int().positive())

export function RbacManagement({ data }: { data: RbacData }) {
  const [view, setView] = useState<RbacView>('roles')
  const [query, setQuery] = useState('')
  const [roles, setRoles] = useState(data.roles)
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(
    () => data.roles[0]?.id ?? null,
  )
  const [expandedRoleFeatures, setExpandedRoleFeatures] = useState<
    Record<number, number[]>
  >({})
  const [features, setFeatures] = useState(data.features)
  const [editingRole, setEditingRole] = useState<Role | null | undefined>()
  const [deletingRoleId, setDeletingRoleId] = useState<number | null>(null)
  const [pendingFeatureId, setPendingFeatureId] = useState<number | null>(null)
  const [deletingRole, setDeletingRole] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const router = useRouter()
  const isRefreshingFeature = useMinimumLoading(pendingFeatureId !== null, 250)
  const normalizedQuery = query.trim().toLowerCase()

  async function refresh() {
    const startedAt = performance.now()
    setRefreshing(true)
    try {
      await router.invalidate()
    } finally {
      const remaining = Math.max(0, 250 - (performance.now() - startedAt))
      if (remaining)
        await new Promise((resolve) => window.setTimeout(resolve, remaining))
      setRefreshing(false)
    }
  }

  useEffect(() => setRoles(data.roles), [data.roles])
  useEffect(() => setFeatures(data.features), [data.features])

  const permissionAssignments = useMemo(() => {
    const assignments = new Map<
      number,
      { permission: Permission; features: Feature[]; roles: Role[] }
    >()
    for (const feature of features) {
      for (const permission of feature.permissions ?? []) {
        const entry = assignments.get(permission.id) ?? {
          permission,
          features: [],
          roles: [],
        }
        entry.features.push(feature)
        assignments.set(permission.id, entry)
      }
    }
    for (const role of roles) {
      for (const permission of role.permissions ?? []) {
        const entry = assignments.get(permission.id) ?? {
          permission,
          features: [],
          roles: [],
        }
        entry.roles.push(role)
        assignments.set(permission.id, entry)
      }
    }
    return [...assignments.values()].sort((a, b) =>
      a.permission.name.localeCompare(b.permission.name),
    )
  }, [features, roles])

  const filteredRoles = roles.filter((role) =>
    [
      role.name,
      role.description,
      ...(role.permissions ?? []).flatMap((permission) => [
        permission.name,
        permission.description,
      ]),
    ]
      .filter(Boolean)
      .some((value) => value?.toLowerCase().includes(normalizedQuery)),
  )
  const selectedRole =
    filteredRoles.find((role) => role.id === selectedRoleId) ??
    filteredRoles[0] ??
    null
  const filteredFeatures = features.filter((feature) =>
    [
      feature.name,
      feature.description,
      ...(feature.permissions ?? []).flatMap((permission) => [
        permission.name,
        permission.description,
      ]),
    ]
      .filter(Boolean)
      .some((value) => value?.toLowerCase().includes(normalizedQuery)),
  )
  const filteredPermissions = permissionAssignments.filter(
    ({ permission, features: assignedFeatures, roles: assignedRoles }) =>
      [
        permission.name,
        permission.description,
        ...assignedFeatures.map((feature) => feature.name),
        ...assignedRoles.map((role) => role.name),
      ]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(normalizedQuery)),
  )

  async function toggleFeature(feature: Feature) {
    const nextEnabled = !feature.enabled
    const startedAt = performance.now()
    setPendingFeatureId(feature.id)
    try {
      await setRbacFeatureEnabled({
        data: { id: feature.id, enabled: nextEnabled },
      })
      setFeatures((current) =>
        current.map((item) =>
          item.id === feature.id ? { ...item, enabled: nextEnabled } : item,
        ),
      )
      toast.success(`${feature.name} ${nextEnabled ? 'enabled' : 'disabled'}`)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not update feature',
      )
    } finally {
      const remaining = Math.max(0, 250 - (performance.now() - startedAt))
      if (remaining)
        await new Promise((resolve) => window.setTimeout(resolve, remaining))
      setPendingFeatureId(null)
    }
  }

  async function saveRole(fields: RoleFields) {
    const existingRole = editingRole ?? null
    if (existingRole) {
      const previewRole = { ...existingRole }
      let roleChanged = false
      let permissionsChanged = false
      if (fields.mode !== 'permissions-only') {
        const parsed = roleDetailsSchema.parse(fields)
        roleChanged =
          parsed.name !== existingRole.name ||
          parsed.description !== (existingRole.description ?? '')
        if (roleChanged)
          await updateRbacRole({
            data: {
              id: existingRole.id,
              name: parsed.name,
              description: parsed.description,
            },
          })
        previewRole.name = parsed.name
        previewRole.description = parsed.description
      }
      if (fields.mode !== 'role-only') {
        const permissionIds = permissionIdsSchema.parse(fields.permission_ids)
        const currentPermissionIds = (existingRole.permissions ?? [])
          .map((permission) => permission.id)
          .sort((a, b) => a - b)
        const nextPermissionIds = [...permissionIds].sort((a, b) => a - b)
        permissionsChanged =
          currentPermissionIds.length !== nextPermissionIds.length ||
          currentPermissionIds.some(
            (id, index) => id !== nextPermissionIds[index],
          )
        if (permissionsChanged)
          await setRbacRolePermissions({
            data: {
              id: existingRole.id,
              permission_ids: permissionIds,
            },
          })
        previewRole.permissions = permissionAssignments
          .filter(({ permission }) => permissionIds.includes(permission.id))
          .map(({ permission }) => permission)
      }
      setRoles((current) =>
        current.map((role) =>
          role.id === existingRole.id ? previewRole : role,
        ),
      )
      toast.success(
        !roleChanged && !permissionsChanged
          ? 'No changes to save'
          : fields.mode === 'role-only'
            ? 'Role details updated'
            : fields.mode === 'permissions-only'
              ? 'Role permissions updated'
              : 'Role and permissions updated',
      )
    } else {
      const parsed = roleDetailsSchema.parse(fields)
      const createdRole = await createRbacRole({ data: parsed })
      const roleWithNoPermissions = { ...createdRole, permissions: [] }
      setRoles((current) => [
        roleWithNoPermissions,
        ...current.filter((role) => role.id !== createdRole.id),
      ])
      // Keep the returned ID in the open editor so a failed permission request
      // can be retried as an edit instead of creating a duplicate role.
      setEditingRole(roleWithNoPermissions)
      if (fields.mode === 'role-and-permissions') {
        const permissionIds = permissionIdsSchema.parse(fields.permission_ids)
        if (permissionIds.length) {
          await setRbacRolePermissions({
            data: { id: createdRole.id, permission_ids: permissionIds },
          })
          const createdPermissions = permissionAssignments
            .filter(({ permission }) => permissionIds.includes(permission.id))
            .map(({ permission }) => permission)
          setRoles((current) =>
            current.map((role) =>
              role.id === createdRole.id
                ? { ...role, permissions: createdPermissions }
                : role,
            ),
          )
          setEditingRole({
            ...roleWithNoPermissions,
            permissions: createdPermissions,
          })
        }
      }
      toast.success(
        fields.mode === 'role-and-permissions'
          ? 'Role created with permissions'
          : 'Role created',
      )
    }
  }

  async function removeRole(role: Role) {
    setDeletingRole(true)
    try {
      await deleteRbacRole({ data: { id: role.id } })
      setRoles((current) => current.filter((item) => item.id !== role.id))
      setDeletingRoleId(null)
      toast.success('Role deleted')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not delete role',
      )
    } finally {
      setDeletingRole(false)
    }
  }

  return (
    <div className="rbac-page">
      <Link to="/" className="back-link">
        <ArrowLeftIcon />
        Back to overview
      </Link>
      <div className="management-title">
        <h1>Roles &amp; Permissions</h1>
        <p>Manage roles, feature access, and permission assignments.</p>
      </div>

      <section className="panel rbac-panel" aria-label="Roles and permissions">
        <div className="panel-header rbac-toolbar">
          <div className="rbac-tabs" role="tablist" aria-label="RBAC sections">
            {(
              [
                ['roles', 'Roles', ShieldCheckIcon, roles.length],
                ['features', 'Features', Squares2X2Icon, features.length],
                [
                  'permissions',
                  'Permissions',
                  KeyIcon,
                  permissionAssignments.length,
                ],
              ] as const
            ).map(([id, label, Icon, count]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                className={view === id ? 'selected' : ''}
                onClick={() => {
                  setView(id)
                  setQuery('')
                }}
              >
                <Icon aria-hidden="true" />
                {label} <span>{count}</span>
              </button>
            ))}
          </div>
          <div className="rbac-toolbar-actions">
            <button
              type="button"
              className="refresh-button"
              disabled={refreshing}
              aria-label={
                refreshing ? 'Refreshing RBAC data' : 'Refresh RBAC data'
              }
              onClick={() => void refresh()}
            >
              {refreshing ? (
                <span className="activity-refresh-spinner" aria-hidden="true" />
              ) : (
                <ArrowPathIcon aria-hidden="true" />
              )}
              {refreshing ? 'Refreshing' : 'Refresh'}
            </button>
            <label className="search-input rbac-search">
              <MagnifyingGlassIcon aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onClick={(event) => event.currentTarget.select()}
                placeholder={`Search ${view}`}
                aria-label={`Search ${view}`}
              />
            </label>
            {view === 'roles' && (
              <button
                type="button"
                className="activity-link"
                onClick={() => setEditingRole(null)}
              >
                Add role <PlusIcon aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {view === 'roles' ? (
          filteredRoles.length ? (
            <div className="rbac-role-browser" role="tabpanel">
              <nav className="rbac-role-nav" aria-label="Roles">
                {filteredRoles.map((role) => {
                  const isSelected = role.id === selectedRole?.id
                  return (
                    <button
                      type="button"
                      key={role.id}
                      className={`rbac-role-nav-item${isSelected ? ' selected' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedRoleId(role.id)
                        setDeletingRoleId(null)
                      }}
                    >
                      <span className="rbac-role-icon">
                        <ShieldCheckIcon aria-hidden="true" />
                      </span>
                      <span className="rbac-role-copy">
                        <strong>{role.name}</strong>
                        <small>
                          {role.description || 'No description provided'}
                        </small>
                      </span>
                      <span
                        className="rbac-count"
                        aria-label={`${role.permissions?.length ?? 0} permissions`}
                      >
                        {role.permissions?.length ?? 0}
                      </span>
                    </button>
                  )
                })}
              </nav>
              {selectedRole && (
                <section
                  className="rbac-role-detail"
                  aria-label={`${selectedRole.name} role details`}
                >
                  <header className="rbac-role-detail-header">
                    <div className="rbac-role-detail-title">
                      <strong>{selectedRole.name}</strong>
                      <span>
                        {selectedRole.description || 'No description provided'}
                      </span>
                    </div>
                    <span className="rbac-count">
                      {selectedRole.permissions?.length ?? 0}{' '}
                      {(selectedRole.permissions?.length ?? 0) === 1
                        ? 'permission'
                        : 'permissions'}
                    </span>
                    <div className="rbac-role-actions">
                      <button
                        type="button"
                        className="scanner-action-icon edit"
                        aria-label={`Edit ${selectedRole.name}`}
                        title="Edit role"
                        onClick={() => setEditingRole(selectedRole)}
                      >
                        <PencilSquareIcon aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="scanner-action-icon danger"
                        aria-label={`Delete ${selectedRole.name}`}
                        title="Delete role"
                        onClick={() =>
                          setDeletingRoleId((current) =>
                            current === selectedRole.id
                              ? null
                              : selectedRole.id,
                          )
                        }
                      >
                        <TrashIcon aria-hidden="true" />
                      </button>
                    </div>
                  </header>
                  {deletingRoleId === selectedRole.id && (
                    <div className="rbac-delete-confirm" role="group">
                      <span>
                        Delete {selectedRole.name}? This can’t be undone.
                      </span>
                      <button
                        type="button"
                        className="details-button"
                        disabled={deletingRole}
                        onClick={() => setDeletingRoleId(null)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="scanner-danger-button"
                        disabled={deletingRole}
                        onClick={() => void removeRole(selectedRole)}
                      >
                        {deletingRole && (
                          <span
                            className="scanner-button-spinner"
                            aria-hidden="true"
                          />
                        )}
                        {deletingRole ? 'Deleting…' : 'Delete role'}
                      </button>
                    </div>
                  )}
                  <RolePermissionGroups
                    roleId={selectedRole.id}
                    permissions={selectedRole.permissions ?? []}
                    features={features}
                    expandedGroupIds={
                      expandedRoleFeatures[selectedRole.id] ?? []
                    }
                    onExpandedChange={(featureId, expanded) => {
                      setExpandedRoleFeatures((current) => {
                        const currentIds = current[selectedRole.id] ?? []
                        const isExpanded = currentIds.includes(featureId)
                        if (isExpanded === expanded) return current
                        const nextIds = expanded
                          ? [...currentIds, featureId]
                          : currentIds.filter((id) => id !== featureId)
                        return { ...current, [selectedRole.id]: nextIds }
                      })
                    }}
                  />
                </section>
              )}
            </div>
          ) : (
            <RbacEmpty query={query} subject="roles" />
          )
        ) : view === 'features' ? (
          filteredFeatures.length ? (
            <div className="rbac-feature-list" role="tabpanel">
              <div className="rbac-feature-list-head" aria-hidden="true">
                <span>Feature</span>
                <span>Permissions</span>
                <span>Status</span>
              </div>
              {filteredFeatures.map((feature) => {
                const pending = pendingFeatureId === feature.id
                return (
                  <article className="rbac-feature-card" key={feature.id}>
                    <div className="rbac-feature-heading">
                      <span className="rbac-role-icon">
                        <Squares2X2Icon aria-hidden="true" />
                      </span>
                      <div className="rbac-role-copy">
                        <strong>{feature.name}</strong>
                        <small>
                          {feature.description || 'No description provided'}
                        </small>
                      </div>
                    </div>
                    <div className="rbac-feature-permissions">
                      {(feature.permissions ?? []).map((permission) => (
                        <span
                          className="rbac-permission-chip"
                          key={permission.id}
                          title={permission.description}
                        >
                          {permission.name}
                        </span>
                      ))}
                      {!feature.permissions?.length && (
                        <small>No permissions in this feature.</small>
                      )}
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={feature.enabled}
                      aria-label={`${feature.enabled ? 'Disable' : 'Enable'} ${feature.name}`}
                      className={`rbac-feature-switch${feature.enabled ? ' enabled' : ''}`}
                      disabled={pendingFeatureId !== null}
                      onClick={() => void toggleFeature(feature)}
                    >
                      <span className="rbac-switch-track">
                        {pending && isRefreshingFeature ? (
                          <span
                            className="activity-refresh-spinner"
                            aria-hidden="true"
                          />
                        ) : (
                          <span />
                        )}
                      </span>
                      <span>{feature.enabled ? 'Enabled' : 'Disabled'}</span>
                    </button>
                  </article>
                )
              })}
            </div>
          ) : (
            <RbacEmpty query={query} subject="features" />
          )
        ) : filteredPermissions.length ? (
          <div className="rbac-permission-list" role="tabpanel">
            <div className="rbac-permission-list-head" aria-hidden="true">
              <span>Permission</span>
              <span>Feature</span>
              <span>Assigned roles</span>
            </div>
            {filteredPermissions.map(
              ({
                permission,
                features: assignedFeatures,
                roles: assignedRoles,
              }) => (
                <article className="rbac-permission-card" key={permission.id}>
                  <div className="rbac-permission-primary">
                    <span className="rbac-permission-icon">
                      <KeyIcon aria-hidden="true" />
                    </span>
                    <div className="rbac-permission-copy">
                      <strong>{permission.name}</strong>
                      <p>
                        {permission.description || 'No description provided'}
                      </p>
                    </div>
                  </div>
                  <div className="rbac-permission-cell">
                    <small className="rbac-permission-cell-label">
                      Feature
                    </small>
                    <div className="rbac-permission-groups">
                      {assignedFeatures.length ? (
                        assignedFeatures.map((feature) => (
                          <span
                            className="rbac-feature-badge"
                            key={`feature-${feature.id}`}
                          >
                            {feature.name}
                          </span>
                        ))
                      ) : (
                        <span className="rbac-permission-unassigned">—</span>
                      )}
                    </div>
                  </div>
                  <div className="rbac-permission-cell">
                    <small className="rbac-permission-cell-label">
                      Assigned roles
                    </small>
                    <div className="rbac-permission-groups">
                      {assignedRoles.length ? (
                        assignedRoles.map((role) => (
                          <span className="role-badge" key={`role-${role.id}`}>
                            {role.name}
                          </span>
                        ))
                      ) : (
                        <span className="rbac-permission-unassigned">
                          No roles
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ),
            )}
          </div>
        ) : (
          <RbacEmpty query={query} subject="permissions" />
        )}
      </section>

      {editingRole !== undefined && (
        <RoleDialog
          role={editingRole}
          features={features}
          onClose={() => setEditingRole(undefined)}
          onSave={saveRole}
        />
      )}
    </div>
  )
}

function RoleDialog({
  role,
  features,
  onClose,
  onSave,
}: {
  role: Role | null
  features: Feature[]
  onClose: () => void
  onSave: (fields: RoleFields) => Promise<void>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [name, setName] = useState(role?.name ?? '')
  const [description, setDescription] = useState(role?.description ?? '')
  const [mode, setMode] = useState<
    'role-only' | 'role-and-permissions' | 'permissions-only'
  >('role-and-permissions')
  const [permissionIds, setPermissionIds] = useState(
    role?.permissions.map((permission) => permission.id) ?? [],
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const rawFields =
      mode === 'role-only'
        ? { mode, name, description }
        : mode === 'permissions-only'
          ? { mode, permission_ids: permissionIds }
          : { mode, name, description, permission_ids: permissionIds }
    const parsed = z
      .discriminatedUnion('mode', [
        z.object({
          mode: z.literal('role-only'),
          ...roleDetailsSchema.shape,
        }),
        z.object({
          mode: z.literal('role-and-permissions'),
          ...roleDetailsSchema.shape,
          permission_ids: permissionIdsSchema,
        }),
        z.object({
          mode: z.literal('permissions-only'),
          permission_ids: permissionIdsSchema,
        }),
      ])
      .safeParse(rawFields)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the role details.')
      return
    }
    const startedAt = performance.now()
    setError('')
    setSaving(true)
    let saved = false
    try {
      await onSave(parsed.data)
      saved = true
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'Could not save role',
      )
    }
    const remaining = Math.max(0, 250 - (performance.now() - startedAt))
    if (remaining)
      await new Promise((resolve) => window.setTimeout(resolve, remaining))
    setSaving(false)
    if (saved) dialog.current?.close()
  }

  return (
    <dialog
      {...(saving ? {} : backdropDismiss)}
      ref={dialog}
      className="scanner-dialog scanner-edit-dialog user-edit-preview rbac-role-dialog"
      aria-labelledby="rbac-role-dialog-title"
      onClose={onClose}
      onCancel={(event) => {
        if (saving) event.preventDefault()
      }}
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="rbac-role-dialog-title">{role ? 'Edit role' : 'Add role'}</h2>
          <p className="scanner-edit-note">
            Set the role details and its assigned permissions.
          </p>
        </div>
      </div>
      <form onSubmit={(event) => void submit(event)} noValidate>
        <div className="rbac-role-dialog-body">
          <div
            className="rbac-edit-modes"
            role="group"
            aria-label="What to edit"
          >
            <button
              type="button"
              aria-pressed={mode === 'role-only'}
              className={mode === 'role-only' ? 'selected' : ''}
              onClick={() => setMode('role-only')}
            >
              Role only
            </button>
            <button
              type="button"
              aria-pressed={mode === 'role-and-permissions'}
              className={mode === 'role-and-permissions' ? 'selected' : ''}
              onClick={() => setMode('role-and-permissions')}
            >
              Role + permissions
            </button>
            {role && (
              <button
                type="button"
                aria-pressed={mode === 'permissions-only'}
                className={mode === 'permissions-only' ? 'selected' : ''}
                onClick={() => setMode('permissions-only')}
              >
                Permissions only
              </button>
            )}
          </div>
          {mode !== 'permissions-only' && (
            <>
              <label className="rbac-field">
                Role name
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  disabled={saving}
                  autoFocus
                />
              </label>
              <label className="rbac-field">
                Description
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  disabled={saving}
                  rows={3}
                />
              </label>
            </>
          )}
          {mode !== 'role-only' && (
            <PermissionPicker
              features={features}
              selectedIds={permissionIds}
              disabled={saving}
              onChange={setPermissionIds}
            />
          )}
          {error && (
            <p className="scanner-status-error" role="alert">
              {error}
            </p>
          )}
        </div>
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
            disabled={saving}
          >
            {saving && (
              <span className="scanner-button-spinner" aria-hidden="true" />
            )}
            {saving
              ? 'Logging…'
              : role
                ? mode === 'permissions-only'
                  ? 'Save permissions'
                  : 'Save changes'
                : mode === 'role-only'
                  ? 'Create role'
                  : 'Create role with permissions'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

function RolePermissionGroups({
  roleId,
  permissions,
  features,
  expandedGroupIds,
  onExpandedChange,
}: {
  roleId: number
  permissions: Permission[]
  features: Feature[]
  expandedGroupIds: number[]
  onExpandedChange: (featureId: number, expanded: boolean) => void
}) {
  const groups = groupAssignedPermissions(permissions, features)

  return (
    <div className="rbac-role-permissions">
      {permissions.length ? (
        groups.map((group) => (
          <details
            className="rbac-picker-group rbac-role-permission-group"
            key={`${roleId}-${group.id}`}
            open={expandedGroupIds.includes(group.id)}
            onToggle={(event) =>
              onExpandedChange(group.id, event.currentTarget.open)
            }
          >
            <summary>
              <span className="rbac-role-permission-group-copy">
                <strong>{group.name}</strong>
                <small>{group.permissions.length} assigned</small>
              </span>
              <ChevronDownIcon aria-hidden="true" />
            </summary>
            <div className="rbac-role-permission-items">
              {group.permissions.map((permission) => (
                <div className="rbac-permission-row" key={permission.id}>
                  <span className="rbac-permission-name">
                    {permission.name}
                  </span>
                  <span>{permission.description || '—'}</span>
                </div>
              ))}
            </div>
          </details>
        ))
      ) : (
        <div
          className="activity-empty-state rbac-role-permission-empty"
          role="status"
        >
          <EmptyStateArt />
          <h3>No permissions assigned</h3>
          <p>This role does not have any permissions yet.</p>
        </div>
      )}
    </div>
  )
}

/** Groups assigned permissions by feature and retains permissions without a feature. */
function groupAssignedPermissions(
  permissions: Permission[],
  features: Feature[],
) {
  const permissionById = new Map(
    permissions.map((permission) => [permission.id, permission]),
  )
  const groupedIds = new Set<number>()
  const groups = features.flatMap((feature) => {
    const assigned = (feature.permissions ?? []).flatMap((permission) => {
      const rolePermission = permissionById.get(permission.id)
      if (!rolePermission) return []
      groupedIds.add(permission.id)
      return [rolePermission]
    })
    return assigned.length
      ? [{ id: feature.id, name: feature.name, permissions: assigned }]
      : []
  })

  const ungroupedPermissions = permissions.filter(
    (permission) => !groupedIds.has(permission.id),
  )
  if (ungroupedPermissions.length) {
    groups.push({
      id: -1,
      name: 'Other permissions',
      permissions: ungroupedPermissions,
    })
  }

  return groups
}

function PermissionPicker({
  features,
  selectedIds,
  onChange,
  disabled,
}: {
  features: Feature[]
  selectedIds: number[]
  onChange: (ids: number[]) => void
  disabled: boolean
}) {
  const [query, setQuery] = useState('')
  const [expandedGroups, setExpandedGroups] = useState<Set<number>>(
    () =>
      new Set(
        features
          .filter((feature) =>
            feature.permissions?.some((permission) =>
              selectedIds.includes(permission.id),
            ),
          )
          .map((feature) => feature.id),
      ),
  )
  const normalizedQuery = query.trim().toLowerCase()
  const groups = features
    .map((feature) => ({
      id: feature.id,
      name: feature.name,
      permissions: (feature.permissions ?? []).filter((permission) =>
        [permission.name, permission.description]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(normalizedQuery)),
      ),
    }))
    .filter((feature) => feature.permissions.length > 0)
  const visiblePermissionIds = groups.flatMap((group) =>
    group.permissions.map((permission) => permission.id),
  )
  const selectedVisibleCount = visiblePermissionIds.filter((id) =>
    selectedIds.includes(id),
  ).length

  function setGroupSelected(ids: number[], select: boolean) {
    const next = new Set(selectedIds)
    for (const id of ids) {
      if (select) next.add(id)
      else next.delete(id)
    }
    onChange([...next])
  }

  return (
    <section className="rbac-permission-picker" aria-label="Assign permissions">
      <div className="rbac-picker-heading">
        <div>
          <strong>Permissions</strong>
          <span>{selectedIds.length} selected</span>
        </div>
        <button
          type="button"
          className="rbac-clear-permissions"
          disabled={disabled || selectedIds.length === 0}
          onClick={() => onChange([])}
        >
          Clear all
        </button>
      </div>
      <label className="search-input rbac-permission-search">
        <MagnifyingGlassIcon aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => {
            const value = event.target.value
            setQuery(value)
            if (value.trim())
              setExpandedGroups(new Set(features.map((feature) => feature.id)))
          }}
          placeholder="Find a permission"
          aria-label="Find a permission"
          disabled={disabled}
        />
      </label>
      <div className="rbac-permission-groups-list">
        {groups.length ? (
          groups.map((group) => {
            const ids = group.permissions.map((permission) => permission.id)
            const selectedInGroup = ids.filter((id) =>
              selectedIds.includes(id),
            ).length
            const expanded = expandedGroups.has(group.id)
            return (
              <section className="rbac-picker-group" key={group.id}>
                <header>
                  <button
                    type="button"
                    className="rbac-picker-group-toggle"
                    aria-expanded={expanded}
                    onClick={() =>
                      setExpandedGroups((current) => {
                        const next = new Set(current)
                        if (next.has(group.id)) next.delete(group.id)
                        else next.add(group.id)
                        return next
                      })
                    }
                  >
                    <span>
                      <strong>{group.name}</strong>
                      <small>
                        {selectedInGroup}/{ids.length} selected
                      </small>
                    </span>
                    <ChevronDownIcon aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="rbac-picker-select-all"
                    disabled={disabled}
                    onClick={() =>
                      setGroupSelected(ids, selectedInGroup !== ids.length)
                    }
                  >
                    {selectedInGroup === ids.length ? 'Clear' : 'Select all'}
                  </button>
                </header>
                {expanded && (
                  <div className="rbac-picker-options">
                    {group.permissions.map((permission) => (
                      <label className="rbac-picker-option" key={permission.id}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(permission.id)}
                          disabled={disabled}
                          onChange={() =>
                            setGroupSelected(
                              [permission.id],
                              !selectedIds.includes(permission.id),
                            )
                          }
                        />
                        <span>
                          <strong>{permission.name}</strong>
                          {permission.description && (
                            <small>{permission.description}</small>
                          )}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </section>
            )
          })
        ) : (
          <p className="rbac-picker-empty">
            {features.some((feature) => feature.permissions?.length)
              ? 'No permissions match that search.'
              : 'No feature permissions are available.'}
          </p>
        )}
      </div>
      <p className="rbac-picker-summary" aria-live="polite">
        {normalizedQuery
          ? `${selectedVisibleCount} selected in these results`
          : `${selectedIds.length} permission${selectedIds.length === 1 ? '' : 's'} assigned to this role`}
      </p>
    </section>
  )
}

function RbacEmpty({ query, subject }: { query: string; subject: string }) {
  return (
    <div className="directory-empty" role="status">
      <KeyIcon aria-hidden="true" />
      <strong>
        {query ? `No matching ${subject}` : `No ${subject} available`}
      </strong>
      <p>
        {query
          ? 'Try another search.'
          : 'There is no RBAC data to display yet.'}
      </p>
    </div>
  )
}
