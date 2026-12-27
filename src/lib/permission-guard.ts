import type { AuthProfile } from '../types/auth'
import type { Permission } from './permissions'

/** Error raised before a protected route can load without the required access. */
export class PermissionGuardError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PermissionGuardError'
  }
}

/** Blocks a protected route and sends the failure to the shared router boundary. */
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
