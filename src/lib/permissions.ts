/** Permissions currently defined by the backend RBAC catalog. */
export const permissionCatalog = [
  'audit.read',
  'dashboard.read',
  'rbac.hard_delete',
  'rbac.manage',
  'scanners.checkout',
  'scanners.create',
  'scanners.delete',
  'scanners.hard_delete',
  'scanners.maintenance',
  'scanners.read',
  'scanners.return',
  'scanners.update',
  'settings.manage',
  'users.create',
  'users.delete',
  'users.hard_delete',
  'users.manage_sessions',
  'users.read',
  'users.update',
] as const

/** A valid permission in `<feature>.<action>` form. */
export type Permission = (typeof permissionCatalog)[number]

/** Feature prefixes present in the permission catalog. */
export type PermissionFeature = Permission extends `${infer Feature}.${string}`
  ? Feature
  : never

/** Action suffixes present in the permission catalog. */
export type PermissionAction = Permission extends `${string}.${infer Action}`
  ? Action
  : never

export interface ParsedPermission {
  permission: Permission
  feature: PermissionFeature
  action: PermissionAction
}

const permissionSet: ReadonlySet<string> = new Set(permissionCatalog)

/** Checks whether an API string belongs to the permission catalog. */
export function isPermission(value: string): value is Permission {
  return permissionSet.has(value)
}

/** Splits a known permission into its feature prefix and action suffix. */
export function parsePermission(value: string): ParsedPermission | null {
  if (!isPermission(value)) return null

  const [feature, action] = value.split('.') as [
    PermissionFeature,
    PermissionAction,
  ]

  return { permission: value, feature, action }
}

/** Builds a permission only when the feature/action pair exists in the catalog. */
export function makePermission(
  feature: PermissionFeature,
  action: PermissionAction,
): Permission | null {
  const value = `${feature}.${action}`
  return isPermission(value) ? value : null
}
