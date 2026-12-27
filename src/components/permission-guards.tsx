import { cloneElement, isValidElement } from 'react'
import type { MouseEvent, ReactElement, ReactNode } from 'react'
import { usePermission } from './permission-provider'
import type { Permission } from '../lib/permissions'

type GuardMode = 'hide' | 'disable'

/** Shows children only when every supplied permission condition is satisfied. */
export function Can({
  I,
  any,
  all,
  fallback = null,
  mode = 'hide',
  tooltip,
  children,
}: {
  I?: Permission
  any?: readonly Permission[]
  all?: readonly Permission[]
  fallback?: ReactNode
  mode?: GuardMode
  tooltip?: string
  children: ReactNode
}) {
  const { can, canAny, canAll } = usePermission()
  const allowed =
    (I === undefined || can(I)) &&
    (any === undefined || canAny(any)) &&
    (all === undefined || canAll(all))

  if (allowed) return children
  if (mode === 'hide') return fallback
  if (!isValidElement(children)) return fallback

  const child = children as ReactElement<Record<string, unknown>>
  const nativeType = typeof child.type === 'string' ? child.type : ''
  const supportsDisabled = ['button', 'input', 'select', 'textarea'].includes(
    nativeType,
  )
  const disabledChild = cloneElement(child, {
    'aria-disabled': true,
    ...(supportsDisabled ? { disabled: true } : { tabIndex: -1 }),
    onClick: (event: MouseEvent<HTMLElement>) => {
      event.preventDefault()
      event.stopPropagation()
    },
  })

  return (
    <span className="permission-guard-disabled" title={tooltip}>
      {disabledChild}
    </span>
  )
}

/** Shows children when the user has at least one of the named roles. */
export function RoleGuard({
  roles,
  fallback = null,
  children,
}: {
  roles: readonly string[]
  fallback?: ReactNode
  children: ReactNode
}) {
  const permission = usePermission()
  return roles.some(permission.hasRole) ? children : fallback
}
