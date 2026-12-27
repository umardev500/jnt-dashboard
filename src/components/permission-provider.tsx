import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { getAuthProfile } from '../server/auth'
import type { AuthProfile } from '../types/auth'
import { isPermission } from '../lib/permissions'
import type { Permission, PermissionFeature } from '../lib/permissions'

export type PermissionStatus = 'idle' | 'loading' | 'ready' | 'error'

interface PermissionContextValue {
  profile: AuthProfile | null
  permissions: ReadonlySet<Permission>
  roles: ReadonlySet<string>
  status: PermissionStatus
  error: Error | null
  refresh: () => Promise<void>
  reset: () => void
  can: (permission: Permission) => boolean
  canAny: (permissions: readonly Permission[]) => boolean
  canAll: (permissions: readonly Permission[]) => boolean
  canFeature: (feature: PermissionFeature) => boolean
  hasRole: (role: string) => boolean
}

const PermissionContext = createContext<PermissionContextValue | null>(null)

/** Shares the authenticated profile and normalized permissions across the UI. */
export function PermissionProvider({
  children,
  initialProfile,
  initialError,
}: {
  children: ReactNode
  initialProfile: AuthProfile | null
  initialError?: string | null
}) {
  const [profile, setProfile] = useState<AuthProfile | null>(initialProfile)
  const [status, setStatus] = useState<PermissionStatus>(
    initialProfile ? 'ready' : initialError ? 'error' : 'idle',
  )
  const [error, setError] = useState<Error | null>(
    initialError ? new Error(initialError) : null,
  )

  useEffect(() => {
    setProfile(initialProfile)
    setError(initialError ? new Error(initialError) : null)
    setStatus(initialProfile ? 'ready' : initialError ? 'error' : 'idle')
  }, [initialProfile, initialError])

  const permissions = useMemo(
    () =>
      new Set(
        (profile?.permissions ?? []).filter(isPermission),
      ) as ReadonlySet<Permission>,
    [profile],
  )
  const roles = useMemo(
    () => new Set((profile?.roles ?? []).map((role) => role.name)),
    [profile],
  )

  const refresh = useCallback(async () => {
    setStatus('loading')
    setError(null)

    try {
      const nextProfile = await getAuthProfile()
      setProfile(nextProfile)
      setStatus('ready')
    } catch (cause) {
      setProfile(null)
      setError(
        cause instanceof Error
          ? cause
          : new Error('Could not load permissions.'),
      )
      setStatus('error')
    }
  }, [])

  const reset = useCallback(() => {
    setProfile(null)
    setError(null)
    setStatus('idle')
  }, [])

  const can = useCallback(
    (permission: Permission) => permissions.has(permission),
    [permissions],
  )
  const canAny = useCallback(
    (required: readonly Permission[]) => required.some(can),
    [can],
  )
  const canAll = useCallback(
    (required: readonly Permission[]) => required.every(can),
    [can],
  )
  const canFeature = useCallback(
    (feature: PermissionFeature) =>
      [...permissions].some((permission) =>
        permission.startsWith(`${feature}.`),
      ),
    [permissions],
  )
  const hasRole = useCallback((role: string) => roles.has(role), [roles])

  const value = useMemo(
    () => ({
      profile,
      permissions,
      roles,
      status,
      error,
      refresh,
      reset,
      can,
      canAny,
      canAll,
      canFeature,
      hasRole,
    }),
    [
      profile,
      permissions,
      roles,
      status,
      error,
      refresh,
      reset,
      can,
      canAny,
      canAll,
      canFeature,
      hasRole,
    ],
  )

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  )
}

/** Reads permission checks and auth state from the nearest provider. */
export function usePermission(): PermissionContextValue {
  const context = useContext(PermissionContext)
  if (!context) {
    throw new Error('usePermission must be used inside PermissionProvider')
  }

  return context
}
