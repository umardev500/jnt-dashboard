import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  redirect,
  useRouterState,
} from '@tanstack/react-router'
import { Workspace } from '../components/workspace'
import { PermissionProvider } from '../components/permission-provider'
import { PersistentToaster } from '../components/persistent-toaster'
import { RouteErrorScreen } from '../components/route-error-state'
import { themeInitialization } from '../components/theme-toggle'
import { getAuthProfile, hasLoginSession } from '../server/auth'

import appCss from '../styles.css?url'
import loginCss from '../login.css?url'
import userFormCss from '../user-form.css?url'
import settingsDrawerCss from '../settings-drawer.css?url'
import toggleSwitchCss from '../toggle-switch.css?url'

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    if (location.pathname === '/activate') {
      return { authProfile: null, authProfileError: null }
    }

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
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'JNT Console · Operations workspace' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'stylesheet', href: loginCss },
      { rel: 'stylesheet', href: userFormCss },
      { rel: 'stylesheet', href: settingsDrawerCss },
      { rel: 'stylesheet', href: toggleSwitchCss },
    ],
  }),
  component: RootLayout,
  errorComponent: RootError,
  shellComponent: RootDocument,
})

function RootLayout() {
  const { authProfile, authProfileError } = Route.useRouteContext()
  const isPublic = useRouterState({
    select: (state) =>
      state.location.pathname === '/login' ||
      state.location.pathname === '/activate',
  })

  return (
    <>
      {isPublic ? (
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
  return <RouteErrorScreen error={error} />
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
