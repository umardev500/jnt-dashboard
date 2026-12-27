import {
  ArrowRightIcon,
  ExclamationTriangleIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline'
import { Link } from '@tanstack/react-router'
import { PermissionGuardError } from '../lib/permission-guard'

/** Displays a route error without leaving the application shell visible underneath. */
export function RouteErrorScreen({ error }: { error: unknown }) {
  const serializedError =
    typeof error === 'object' && error !== null
      ? (error as { name?: unknown; message?: unknown })
      : null
  const errorName =
    error instanceof Error
      ? error.name
      : typeof serializedError?.name === 'string'
        ? serializedError.name
        : ''
  const message =
    error instanceof Error
      ? error.message
      : typeof serializedError?.message === 'string'
        ? serializedError.message
        : 'Something went wrong while loading this page. Please try again.'
  const isPermissionError =
    error instanceof PermissionGuardError ||
    errorName === 'PermissionGuardError' ||
    message.startsWith('You do not have permission to access this page (')

  return (
    <main className="route-error-screen">
      <section
        className={`panel permission-state ${isPermissionError ? 'denied' : 'failed'}`}
        role="alert"
      >
        <div className="permission-state-icon" aria-hidden="true">
          {isPermissionError ? (
            <ShieldExclamationIcon />
          ) : (
            <ExclamationTriangleIcon />
          )}
        </div>
        <div className="permission-state-copy">
          <span className="permission-state-eyebrow">
            {isPermissionError ? 'Access check' : 'Page error'}
          </span>
          <h1>
            {isPermissionError ? 'Access unavailable' : 'Page unavailable'}
          </h1>
          <p>{message}</p>
          <Link to="/profile" className="permission-state-action">
            Review my profile
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  )
}
