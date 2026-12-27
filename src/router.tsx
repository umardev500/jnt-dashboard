import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { RouteErrorScreen } from './components/route-error-state'
import { routeTree } from './routeTree.gen'

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    defaultErrorComponent: RouteErrorScreen,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
