import {
  ArrowRightIcon,
  ArrowRightOnRectangleIcon,
  ExclamationTriangleIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { PermissionGuardError } from '../lib/permission-guard'
import { logout } from '../server/auth'

const MINIMUM_LOGOUT_LOADING_MS = 250

/** Displays a route error without leaving the application shell visible underneath. */
export function RouteErrorScreen({ error }: { error: unknown }) {
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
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
          <div className="permission-state-actions">
            <Link to="/profile" className="permission-state-action">
              Review my profile
              <ArrowRightIcon aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="permission-state-action permission-state-logout"
              disabled={loggingOut}
              onClick={async () => {
                const startedAt = performance.now()
                setLoggingOut(true)
                setLogoutError('')
                let didLogOut = false

                try {
                  await logout()
                  didLogOut = true
                } catch (cause) {
                  setLogoutError(
                    cause instanceof Error
                      ? cause.message
                      : 'Could not sign out. Please try again.',
                  )
                } finally {
                  const remainingTime = Math.max(
                    0,
                    MINIMUM_LOGOUT_LOADING_MS - (performance.now() - startedAt),
                  )
                  if (remainingTime > 0) {
                    await new Promise((resolve) =>
                      window.setTimeout(resolve, remainingTime),
                    )
                  }
                  setLoggingOut(false)
                }

                if (didLogOut) await navigate({ to: '/login' })
              }}
            >
              {loggingOut ? (
                <span
                  className="permission-state-logout-spinner"
                  aria-hidden="true"
                />
              ) : (
                <ArrowRightOnRectangleIcon aria-hidden="true" />
              )}
              {loggingOut ? 'Signing out…' : 'Log out'}
            </button>
          </div>
          {logoutError && (
            <p className="permission-state-logout-error" role="alert">
              {logoutError}
            </p>
          )}
        </div>
      </section>
    </main>
  )
}
