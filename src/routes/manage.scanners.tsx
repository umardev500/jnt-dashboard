import {
  createFileRoute,
  Link,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { useCallback, useState } from 'react'
import { ScannerInventory } from '../components/scanner-inventory'
import { getScanners } from '../server/scanners'
import { DEFAULT_SCANNER_LIMIT, scannerQuerySchema } from '../lib/scanner-query'
import type { ScannerStatus } from '../types/scanner'
import { requirePermission } from '../lib/permission-guard'

export const Route = createFileRoute('/manage/scanners')({
  beforeLoad: ({ context }) =>
    requirePermission(
      context.authProfile,
      'scanners.read',
      context.authProfileError,
    ),
  validateSearch: scannerQuerySchema,
  // Only filters used by the API should trigger a scanner list request.
  loaderDeps: ({ search: { q, status, cursor, limit, deleted } }) => ({
    q,
    status,
    cursor,
    limit: limit ?? DEFAULT_SCANNER_LIMIT,
    deleted,
  }),
  loader: {
    handler: ({ deps }) => getScanners({ data: deps }),
    staleReloadMode: 'blocking',
  },
  component: Page,
})

function Page() {
  const data = Route.useLoaderData()
  const { q, status, limit, cursor, deleted } = Route.useSearch()
  const [page, setPage] = useState(cursor === undefined ? 1 : 2)
  const router = useRouter()
  const navigate = Route.useNavigate()
  const isFetching = useRouterState({
    select: (state) =>
      state.isLoading ||
      state.matches.some(
        (match) => match.routeId === '/manage/scanners' && !!match.isFetching,
      ),
  })
  const updateQuery = useCallback(
    (value: string) => {
      void navigate({
        // Refetching the current list should preserve the user's scroll position.
        resetScroll: false,
        search: (prev) => ({
          ...prev,
          q: value.trim() || undefined,
          cursor: undefined,
        }),
        replace: true,
      })
      setPage(1)
    },
    [navigate],
  )
  const updateStatus = useCallback(
    (value: ScannerStatus | undefined) => {
      void navigate({
        resetScroll: false,
        search: (prev) => ({
          ...prev,
          status: value,
          cursor: undefined,
        }),
      })
      setPage(1)
    },
    [navigate],
  )
  const updateLimit = useCallback(
    (value: number) => {
      void navigate({
        resetScroll: false,
        search: (prev) => ({
          ...prev,
          limit: value,
          cursor: undefined,
        }),
      })
      setPage(1)
    },
    [navigate],
  )
  const nextPage = () => {
    const nextCursor = data.meta.next_cursor
    if (!data.meta.has_more || !nextCursor) return
    void navigate({
      resetScroll: false,
      search: (prev) => ({ ...prev, cursor: nextCursor }),
    })
    setPage((current) => current + 1)
  }
  const previousPage = () => {
    const previousCursor = data.meta.prev_cursor
    if (!previousCursor) return
    void navigate({
      resetScroll: false,
      search: (prev) => ({ ...prev, cursor: previousCursor }),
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
          <h1>Scanners</h1>
          <p>Browse your scanner inventory and device details.</p>
        </div>
      </div>
      <ScannerInventory
        data={data}
        searchQuery={q ?? ''}
        onSearchChange={updateQuery}
        status={status}
        onStatusChange={updateStatus}
        limit={limit ?? DEFAULT_SCANNER_LIMIT}
        onLimitChange={updateLimit}
        showDeleted={deleted ?? false}
        onShowDeletedChange={(show) => {
          setPage(1)
          void navigate({
            resetScroll: false,
            search: (prev) => ({
              ...prev,
              deleted: show ? true : undefined,
              cursor: undefined,
            }),
          })
        }}
        page={page}
        hasPrevious={cursor !== undefined && !!data.meta.prev_cursor}
        onNextPage={nextPage}
        onPreviousPage={previousPage}
        onRefresh={() => router.invalidate()}
        isFetching={isFetching}
      />
    </div>
  )
}
