import {
  createFileRoute,
  Link,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import {
  ArrowPathIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useRef, useState } from 'react'
import { ActivityTable } from '../components/activity-table'
import { useMinimumLoading } from '../components/use-minimum-loading'
import {
  DEFAULT_ACTIVITY_PAGE_LIMIT,
  MAX_ACTIVITY_PAGE_LIMIT,
} from '../lib/activity-query'
import { getScannerHistory } from '../server/activity'
import { requirePermission } from '../lib/permission-guard'

type ActivitySearch = {
  scanner_id?: number
  active?: boolean
  limit?: number
  q?: string
  cursor?: string
}

function positiveInteger(value: unknown, max: number) {
  const number =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number(value)
        : NaN
  return Number.isSafeInteger(number) && number > 0 && number <= max
    ? number
    : undefined
}

export const Route = createFileRoute('/activity')({
  beforeLoad: ({ context }) =>
    requirePermission(
      context.authProfile,
      'scanners.read',
      context.authProfileError,
    ),
  validateSearch: (search: Record<string, unknown>): ActivitySearch => ({
    scanner_id: positiveInteger(search.scanner_id, Number.MAX_SAFE_INTEGER),
    active:
      search.active === true || search.active === 'true'
        ? true
        : search.active === false || search.active === 'false'
          ? false
          : undefined,
    limit: positiveInteger(search.limit, MAX_ACTIVITY_PAGE_LIMIT),
    q:
      typeof search.q === 'string' && search.q.trim()
        ? search.q.trim()
        : undefined,
    cursor:
      typeof search.cursor === 'string' &&
      /^[A-Za-z0-9_-]+$/.test(search.cursor)
        ? search.cursor
        : undefined,
  }),
  // Only API-backed search values should trigger a history request.
  loaderDeps: ({ search: { scanner_id, active, limit, q, cursor } }) => ({
    scanner_id,
    active,
    limit,
    q,
    cursor,
  }),
  loader: {
    handler: ({ deps }) =>
      getScannerHistory({
        data: {
          scannerId: deps.scanner_id,
          active: deps.active,
          limit: deps.limit ?? DEFAULT_ACTIVITY_PAGE_LIMIT,
          q: deps.q,
          cursor: deps.cursor,
        },
      }),
    staleReloadMode: 'blocking',
  },
  component: ActivityPage,
  errorComponent: HistoryError,
})

function HistoryError() {
  const router = useRouter()
  return (
    <section className="panel panel-header">
      <h2>History could not be loaded</h2>
      <p>Please try again or return to the scanner inventory.</p>
      <div className="scanner-row-actions">
        <button
          className="details-button"
          onClick={() => void router.invalidate()}
        >
          Retry
        </button>
        <Link to="/manage/scanners" className="details-button">
          Scanners
        </Link>
      </div>
    </section>
  )
}

function ActivityPage() {
  const { items, meta } = Route.useLoaderData()
  const { scanner_id, active, limit, q, cursor } = Route.useSearch()
  const [page, setPage] = useState(cursor === undefined ? 1 : 2)
  const navigate = Route.useNavigate()
  const router = useRouter()
  const isFetching = useRouterState({
    select: (state) =>
      state.isLoading ||
      state.matches.some(
        (match) => match.routeId === '/activity' && !!match.isFetching,
      ),
  })
  const showRefreshSpinner = useMinimumLoading(isFetching)
  const [query, setQuery] = useState(q ?? '')
  const urlQuery = useRef(q ?? '')
  const searchInputChanged = useRef(false)
  urlQuery.current = q ?? ''
  const filter = active === undefined ? 'all' : active ? 'active' : 'returned'
  const filtered = items
  useEffect(() => {
    setQuery(q ?? '')
    searchInputChanged.current = false
  }, [q])
  useEffect(() => {
    if (!searchInputChanged.current) return
    const timeout = window.setTimeout(() => {
      const nextQuery = query.trim()
      if (nextQuery === urlQuery.current) {
        searchInputChanged.current = false
        return
      }
      searchInputChanged.current = false
      void navigate({
        resetScroll: false,
        replace: true,
        search: (previous) => ({
          ...previous,
          q: nextQuery || undefined,
          cursor: undefined,
        }),
      })
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timeout)
  }, [query, navigate])

  function setFilter(value: 'all' | 'active' | 'returned') {
    void navigate({
      resetScroll: false,
      search: (previous) => ({
        ...previous,
        active: value === 'all' ? undefined : value === 'active',
        q,
        cursor: undefined,
      }),
    })
    setPage(1)
  }

  function changeCursorPage(nextPage: number) {
    if (nextPage < page) {
      const previousCursor = meta.prev_cursor
      if (!previousCursor) return
      void navigate({
        resetScroll: false,
        search: (previous) => ({ ...previous, cursor: previousCursor }),
      })
      setPage((current) => Math.max(1, current - 1))
      return
    }

    const nextCursor = meta.next_cursor
    if (!meta.has_more || !nextCursor) return
    void navigate({
      resetScroll: false,
      search: (previous) => ({ ...previous, cursor: nextCursor }),
    })
    setPage((current) => current + 1)
  }

  return (
    <div className="activity-view">
      <nav className="history-breadcrumb" aria-label="Breadcrumb">
        <Link to={scanner_id === undefined ? '/' : '/manage/scanners'}>
          {scanner_id === undefined ? 'Overview' : 'Scanners'}
        </Link>
        <ChevronRightIcon aria-hidden="true" />
        <span>History</span>
      </nav>
      <div className="page-heading">
        <div>
          <h1>Checkout &amp; return history</h1>
          <p>
            {scanner_id === undefined
              ? 'Track scanner checkouts, returns, and who handled each device.'
              : `History for scanner #${scanner_id}.`}
          </p>
        </div>
        {scanner_id !== undefined && (
          <Link to="/activity" search={{}} className="activity-link">
            All history
          </Link>
        )}
      </div>
      <section className="panel activity-panel history-panel">
        <div className="panel-header history-panel-header">
          <div className="history-records-heading">
            <div>
              <h2>Records</h2>
              <p>{items.length} loaded · Asia/Jakarta</p>
            </div>
            <button
              type="button"
              className="refresh-button"
              aria-label="Refresh activity"
              title="Refresh activity"
              disabled={showRefreshSpinner}
              onClick={() => void router.invalidate()}
            >
              {showRefreshSpinner ? (
                <span className="activity-refresh-spinner" aria-hidden="true" />
              ) : (
                <ArrowPathIcon aria-hidden="true" />
              )}
              {showRefreshSpinner ? 'Refreshing' : 'Refresh'}
            </button>
          </div>
        </div>
        <div className="activity-toolbar">
          <div className="activity-filters" aria-label="Filter by status">
            {(['all', 'active', 'returned'] as const).map((value) => (
              <button
                key={value}
                className={filter === value ? 'filter-selected' : ''}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {value === 'all'
                  ? 'All'
                  : value === 'active'
                    ? 'In use'
                    : 'Returned'}
              </button>
            ))}
          </div>
          <label className="search-input">
            <MagnifyingGlassIcon />
            <input
              value={query}
              onClick={(event) => event.currentTarget.select()}
              onChange={(event) => {
                searchInputChanged.current = true
                setQuery(event.target.value)
              }}
              placeholder="Search history"
              aria-label="Search history"
            />
          </label>
        </div>
        <ActivityTable
          items={filtered}
          paginated
          pageIndex={0}
          currentPage={page}
          pageSize={limit ?? DEFAULT_ACTIVITY_PAGE_LIMIT}
          onPageChange={changeCursorPage}
          canPreviousPage={cursor !== undefined}
          canNextPage={meta.has_more && items.length > 0}
          onPageSizeChange={(value) => {
            setPage(1)
            void navigate({
              resetScroll: false,
              search: (prev) => ({
                ...prev,
                limit: value,
                cursor: undefined,
              }),
            })
          }}
        />
      </section>
    </div>
  )
}
