import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
  redirect,
  useRouterState,
} from '@tanstack/react-router'
import {
  ArrowRightIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline'
import { Workspace } from '../components/workspace'
import { PermissionProvider } from '../components/permission-provider'
import { PersistentToaster } from '../components/persistent-toaster'
import { themeInitialization } from '../components/theme-toggle'
import { getAuthProfile, hasLoginSession } from '../server/auth'
import { PermissionGuardError } from '../lib/permission-guard'

import appCss from '../styles.css?url'
import loginCss from '../login.css?url'
import userFormCss from '../user-form.css?url'

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    const hasSession = await hasLoginSession()
    if (location.pathname === '/login') {
      if (hasSession) throw redirect({ to: '/' })
      return { authProfile: null, authProfileError: null }
    }
    if (!hasSession) {
      throw redirect({ to: '/login' })
    }

    try {
      return {
        authProfile: await getAuthProfile(),
        authProfileError: null,
      }
    } catch {
      return {
        authProfile: null,
        authProfileError: 'Could not load your access profile.',
      }
    }
  },
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'JNT Console · Operations workspace',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
      {
        rel: 'stylesheet',
        href: loginCss,
      },
      {
        rel: 'stylesheet',
        href: userFormCss,
      },
    ],
  }),
  component: RootLayout,
  errorComponent: RootError,
  shellComponent: RootDocument,
})

function RootLayout() {
  const { authProfile, authProfileError } = Route.useRouteContext()
  const isLogin = useRouterState({
    select: (state) => state.location.pathname === '/login',
  })
  return (
    <>
      {isLogin ? (
        <Outlet />
      ) : (
        <PermissionProvider
          initialProfile={authProfile}
          initialError={authProfileError}
        >
          <Workspace>
            <Outlet />
          </Workspace>
        </PermissionProvider>
      )}
      <PersistentToaster />
    </>
  )
}

function RootError({ error }: { error: unknown }) {
  const isPermissionError = error instanceof PermissionGuardError

  return (
    <main className="main-content permission-state-page">
      <section
        className={`panel permission-state ${isPermissionError ? 'denied' : 'failed'}`}
        role="alert"
      >
        <div className="permission-state-icon" aria-hidden="true">
          <ShieldExclamationIcon />
        </div>
        <div className="permission-state-copy">
          <span className="permission-state-eyebrow">
            {isPermissionError ? 'Access check' : 'Page error'}
          </span>
          <h1>
            {isPermissionError
              ? 'You don’t have access to this page'
              : 'We couldn’t load this page'}
          </h1>
          <p>
            {isPermissionError
              ? 'Your current role doesn’t include this section. Ask an administrator to review your access.'
              : 'Something went wrong while loading this page. Please try again.'}
          </p>
          <Link to="/profile" className="permission-state-action">
            Review my profile
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitialization }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
