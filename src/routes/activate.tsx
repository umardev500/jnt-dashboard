import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowRightIcon,
  EyeIcon,
  EyeSlashIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useRef, useState } from 'react'
import { ThemeToggle } from '../components/theme-toggle'
import { activateAccount } from '../server/auth'

export const Route = createFileRoute('/activate')({
  component: ActivatePage,
})

function ActivatePage() {
  const tokenRef = useRef<string | null>(null)
  const [ready, setReady] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [complete, setComplete] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    // Fragments stay in the browser. Remove the token from the address bar once read.
    if (tokenRef.current === null) {
      tokenRef.current =
        new URLSearchParams(window.location.hash.slice(1)).get('token') ?? ''
      if (tokenRef.current) {
        window.history.replaceState(
          window.history.state,
          '',
          window.location.pathname + window.location.search,
        )
      }
    }
    setReady(true)
  }, [])

  return (
    <main className="login-page activate-page">
      <div className="activate-theme">
        <ThemeToggle />
      </div>
      <section className="activate-card" aria-labelledby="activate-title">
        <div className="login-eyebrow">Account access</div>
        <h1 id="activate-title">
          {complete ? 'Account activated' : 'Set your password'}
        </h1>
        {complete ? (
          <>
            <p className="login-intro">
              Your password has been set. You can now sign in.
            </p>
            <Link to="/login" className="activate-login-link">
              Go to sign in <ArrowRightIcon />
            </Link>
          </>
        ) : ready && !tokenRef.current ? (
          <p className="login-intro" role="alert">
            This activation link is missing its token. Open the complete link
            sent to you.
          </p>
        ) : (
          <>
            <p className="login-intro">
              Choose a password to activate your account.
            </p>
            <form
              className="login-form"
              onSubmit={async (event) => {
                event.preventDefault()
                const data = new FormData(event.currentTarget)
                const password = String(data.get('password') ?? '')
                if (password !== String(data.get('confirmation') ?? '')) {
                  setError('Passwords do not match.')
                  return
                }
                if (!tokenRef.current) return
                setError('')
                setSubmitting(true)
                const startedAt = performance.now()
                try {
                  await activateAccount({
                    data: { token: tokenRef.current, password },
                  })
                  tokenRef.current = ''
                  setComplete(true)
                } catch (cause) {
                  setError(
                    cause instanceof Error
                      ? cause.message
                      : 'Could not activate your account.',
                  )
                } finally {
                  const remaining = Math.max(
                    0,
                    300 - (performance.now() - startedAt),
                  )
                  if (remaining)
                    await new Promise((resolve) =>
                      window.setTimeout(resolve, remaining),
                    )
                  setSubmitting(false)
                }
              }}
            >
              {(['password', 'confirmation'] as const).map((name) => (
                <label key={name}>
                  {name === 'password' ? 'New password' : 'Confirm password'}
                  <span className="login-password-field">
                    <input
                      name={name}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      disabled={submitting}
                    />
                    <button
                      type="button"
                      className="login-password-toggle"
                      aria-label={
                        showPassword ? 'Hide passwords' : 'Show passwords'
                      }
                      aria-pressed={showPassword}
                      disabled={submitting}
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeSlashIcon /> : <EyeIcon />}
                    </button>
                  </span>
                </label>
              ))}
              {error && (
                <p className="activate-error" role="alert">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting || !ready}
                aria-busy={submitting}
              >
                {submitting ? (
                  <>
                    <span className="login-button-spinner" /> Activating…
                  </>
                ) : (
                  <>
                    Activate account <ArrowRightIcon />
                  </>
                )}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  )
}
