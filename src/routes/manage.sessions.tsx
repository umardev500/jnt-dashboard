import {
  createFileRoute,
  Link,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { useCallback, useState } from 'react'
import { SessionManagementView } from '../components/session-management'
import { requirePermission } from '../lib/permission-guard'
import { DEFAULT_SESSION_LIMIT, sessionQuerySchema } from '../lib/session-query'
import { getLoginSessions } from '../server/sessions'
import sessionsCss from '../session-management.css?url'
import userDirectoryCss from '../user-directory.css?url'

export const Route = createFileRoute('/manage/sessions')({
  beforeLoad: ({ context }) =>
    requirePermission(
      context.authProfile,
      'users.manage_sessions',
      context.authProfileError,
    ),
  head: () => ({
    links: [
      { rel: 'stylesheet', href: userDirectoryCss },
      { rel: 'stylesheet', href: sessionsCss },
    ],
  }),
  validateSearch: sessionQuerySchema,
  loaderDeps: ({ search: { limit, cursor, user_id, active, q } }) => ({
    limit: limit ?? DEFAULT_SESSION_LIMIT,
    cursor,
    user_id,
    active,
    q,
  }),
  loader: {
    handler: ({ deps }) => getLoginSessions({ data: deps }),
    staleReloadMode: 'blocking',
  },
  component: SessionManagementPage,
})

function SessionManagementPage() {
  const sessions = Route.useLoaderData()
  const { limit, cursor, user_id, active, q } = Route.useSearch()
  const navigate = Route.useNavigate()
  const router = useRouter()
  const [page, setPage] = useState(cursor === undefined ? 1 : 2)
  const isFetching = useRouterState({
    select: (state) =>
      state.isLoading ||
      state.matches.some(
        (match) => match.routeId === '/manage/sessions' && !!match.isFetching,
      ),
  })

  const updateSearch = useCallback(
    (value: string) => {
      setPage(1)
      void navigate({
        resetScroll: false,
        replace: true,
        search: (previous) => ({
          ...previous,
          q: value.trim() || undefined,
          cursor: undefined,
        }),
      })
    },
    [navigate],
  )

  function changeUser(nextUserId: number | undefined) {
    setPage(1)
    void navigate({
      resetScroll: false,
      search: (previous) => ({
        ...previous,
        user_id: nextUserId,
        cursor: undefined,
      }),
    })
  }

  function changeLimit(nextLimit: number) {
    setPage(1)
    void navigate({
      resetScroll: false,
      search: (previous) => ({
        ...previous,
        limit: nextLimit,
        cursor: undefined,
      }),
    })
  }

  function changeActive(nextActive: boolean | undefined) {
    setPage(1)
    void navigate({
      resetScroll: false,
      search: (previous) => ({
        ...previous,
        active: nextActive,
        cursor: undefined,
      }),
    })
  }

  function nextPage() {
    const nextCursor = sessions.meta.next_cursor
    if (!sessions.meta.has_more || !nextCursor) return

    void navigate({
      resetScroll: false,
      search: (previous) => ({ ...previous, cursor: nextCursor }),
    })
    setPage((current) => current + 1)
  }

  function previousPage() {
    const previousCursor = sessions.meta.prev_cursor
    if (!previousCursor) return

    void navigate({
      resetScroll: false,
      search: (previous) => ({ ...previous, cursor: previousCursor }),
    })
    setPage((current) => Math.max(1, current - 1))
  }

  return (
    <div className="inventory-view session-management-view">
      <Link to="/" className="back-link">
        <ArrowLeftIcon aria-hidden="true" />
        Back to overview
      </Link>
      <div className="page-heading">
        <div>
          <h1>Manage sessions</h1>
          <p>Review login activity and end active sessions when needed.</p>
        </div>
      </div>
      <SessionManagementView
        data={sessions}
        userId={user_id}
        onUserChange={changeUser}
        active={active}
        onActiveChange={changeActive}
        searchQuery={q ?? ''}
        onSearchChange={updateSearch}
        limit={limit ?? DEFAULT_SESSION_LIMIT}
        onLimitChange={changeLimit}
        page={page}
        hasPrevious={cursor !== undefined && !!sessions.meta.prev_cursor}
        onNextPage={nextPage}
        onPreviousPage={previousPage}
        onRefresh={() => router.invalidate()}
        isFetching={isFetching}
      />
    </div>
  )
}
