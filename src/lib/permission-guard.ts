import type { AuthProfile } from '../types/auth'
import type { Permission } from './permissions'

/** Error thrown by route loaders when the signed-in user lacks a permission. */
export class PermissionGuardError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PermissionGuardError'
  }
}

/** Stops a route before its loader runs when access cannot be verified. */
export function requirePermission(
  profile: AuthProfile | null,
  permission: Permission,
  profileError?: string | null,
): void {
  if (!profile) {
    throw new PermissionGuardError(
      profileError
        ? 'Could not verify your access. Please try again.'
        : 'Your access profile is not available. Please try again.',
    )
  }

  if (!profile.permissions.includes(permission)) {
    throw new PermissionGuardError(
      `You do not have permission to access this page (${permission}).`,
    )
  }
}
