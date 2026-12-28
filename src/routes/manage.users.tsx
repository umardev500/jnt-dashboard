import {
  createFileRoute,
  Link,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { useCallback, useState } from 'react'
import { UserDirectoryView } from '../components/user-directory'
import { getUsers } from '../server/users'
import { DEFAULT_USER_LIMIT, userQuerySchema } from '../lib/user-query'
import userDirectoryCss from '../user-directory.css?url'
import { requirePermission } from '../lib/permission-guard'

export const Route = createFileRoute('/manage/users')({
  beforeLoad: ({ context }) =>
    requirePermission(
      context.authProfile,
      'users.read',
      context.authProfileError,
    ),
  head: () => ({ links: [{ rel: 'stylesheet', href: userDirectoryCss }] }),
  validateSearch: userQuerySchema,
  loaderDeps: ({ search: { q, limit, cursor, role_id, deleted } }) => ({
    q,
    limit: limit ?? DEFAULT_USER_LIMIT,
    cursor,
    role_id,
    deleted,
  }),
  loader: {
    handler: ({ deps }) => getUsers({ data: deps }),
    staleReloadMode: 'blocking',
  },
  component: Page,
})

function Page() {
  const users = Route.useLoaderData()
  const { q, limit, cursor, role_id, deleted } = Route.useSearch()
  const navigate = Route.useNavigate()
  const router = useRouter()
  const [page, setPage] = useState(cursor === undefined ? 1 : 2)
  const isFetching = useRouterState({
    select: (state) =>
      state.isLoading ||
      state.matches.some(
        (match) => match.routeId === '/manage/users' && !!match.isFetching,
      ),
  })
  const updateQuery = useCallback(
    (value: string) => {
      void navigate({
        resetScroll: false,
        replace: true,
        search: (previous) => ({
          ...previous,
          q: value.trim() || undefined,
          cursor: undefined,
        }),
      })
      setPage(1)
    },
    [navigate],
  )
  const updateRole = (value: number | undefined) => {
    void navigate({
      resetScroll: false,
      search: (previous) => ({
        ...previous,
        role_id: value,
        cursor: undefined,
      }),
    })
    setPage(1)
  }
  const updateLimit = (value: number) => {
    void navigate({
      resetScroll: false,
      search: (previous) => ({
        ...previous,
        limit: value,
        cursor: undefined,
      }),
    })
    setPage(1)
  }
  const nextPage = () => {
    const nextCursor = users.meta.next_cursor
    if (!users.meta.has_more || !nextCursor) return
    void navigate({
      resetScroll: false,
      search: (previous) => ({ ...previous, cursor: nextCursor }),
    })
    setPage((current) => current + 1)
  }
  const previousPage = () => {
    const previousCursor = users.meta.prev_cursor
    if (!previousCursor) return
    void navigate({
      resetScroll: false,
      search: (previous) => ({ ...previous, cursor: previousCursor }),
    })
    setPage((current) => Math.max(1, current - 1))
  }
  return (
    <div className="inventory-view">
      <Link to="/" className="back-link">
        <ArrowLeftIcon />
        Back to overview
      </Link>
      <div className="page-heading">
        <div>
          <h1>Users</h1>
          <p>Browse your workspace user directory.</p>
        </div>
      </div>
      <UserDirectoryView
        data={users}
        searchQuery={q ?? ''}
        onSearchChange={updateQuery}
        roleId={role_id}
        showDeleted={deleted ?? false}
        onShowDeletedChange={(show) => {
          void navigate({
            resetScroll: false,
            search: (previous) => ({
              ...previous,
              deleted: show ? true : undefined,
              cursor: undefined,
            }),
          })
          setPage(1)
        }}
        onRoleChange={updateRole}
        limit={limit ?? DEFAULT_USER_LIMIT}
        onLimitChange={updateLimit}
        page={page}
        hasPrevious={cursor !== undefined && !!users.meta.prev_cursor}
        onNextPage={nextPage}
        onPreviousPage={previousPage}
        onRefresh={() => router.invalidate()}
        onManageSessions={(userId) =>
          void navigate({ to: '/manage/sessions', search: { user_id: userId } })
        }
        isFetching={isFetching}
      />
    </div>
  )
}
