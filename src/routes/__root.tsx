import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  redirect,
  useRouterState,
} from '@tanstack/react-router'
import { Workspace } from '../components/workspace'
import { PersistentToaster } from '../components/persistent-toaster'
import { themeInitialization } from '../components/theme-toggle'
import { hasLoginSession } from '../server/auth'

import appCss from '../styles.css?url'
import loginCss from '../login.css?url'
import userFormCss from '../user-form.css?url'

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    const hasSession = await hasLoginSession()
    if (location.pathname === '/login') {
      if (hasSession) throw redirect({ to: '/' })
      return
    }
    if (!hasSession) {
      throw redirect({ to: '/login' })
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
  shellComponent: RootDocument,
})

function RootLayout() {
  const isLogin = useRouterState({
    select: (state) => state.location.pathname === '/login',
  })
  return (
    <>
      {isLogin ? (
        <Outlet />
      ) : (
        <Workspace>
          <Outlet />
        </Workspace>
      )}
      <PersistentToaster />
    </>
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
