import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import {
  ChevronRightIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline'
import { useState } from 'react'
import { ActivityTable } from '../components/activity-table'
import { getActivity, getScannerHistory } from '../server/activity'

type ActivitySearch = {
  scannerId?: number
  active?: boolean
  limit?: number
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
  validateSearch: (search: Record<string, unknown>): ActivitySearch => ({
    scannerId: positiveInteger(search.scannerId, Number.MAX_SAFE_INTEGER),
    active:
      search.active === true || search.active === 'true'
        ? true
        : search.active === false || search.active === 'false'
          ? false
          : undefined,
    limit: positiveInteger(search.limit, 100),
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) =>
    deps.scannerId !== undefined
      ? getScannerHistory({
          data: {
            scannerId: deps.scannerId,
            active: deps.active,
            limit: deps.limit ?? 20,
          },
        })
      : getActivity(),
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
  const { items, pagination } = Route.useLoaderData()
  const { scannerId, active, limit } = Route.useSearch()
  const navigate = Route.useNavigate()
  const [query, setQuery] = useState('')
  const filter = active === undefined ? 'all' : active ? 'active' : 'returned'
  const search = query.trim().toLowerCase()
  const filtered = items.filter((item) => {
    const matchesStatus =
      scannerId !== undefined ||
      active === undefined ||
      (active ? !item.returned_at : !!item.returned_at)
    const matchesSearch = [
      item.asset_tag,
      item.user.name,
      item.user.username,
    ].some((value) => value.toLowerCase().includes(search))
    return matchesStatus && matchesSearch
  })

  function setFilter(value: 'all' | 'active' | 'returned') {
    void navigate({
      resetScroll: false,
      search: (previous) => ({
        ...previous,
        active: value === 'all' ? undefined : value === 'active',
      }),
    })
  }

  return (
    <div className="activity-view">
      <nav className="history-breadcrumb" aria-label="Breadcrumb">
        <Link to={scannerId === undefined ? '/' : '/manage/scanners'}>
          {scannerId === undefined ? 'Overview' : 'Scanners'}
        </Link>
        <ChevronRightIcon aria-hidden="true" />
        <span>History</span>
      </nav>
      <div className="page-heading">
        <div>
          <h1>Checkout &amp; return history</h1>
          <p>
            {scannerId === undefined
              ? 'Track scanner checkouts, returns, and who handled each device.'
              : `History for scanner #${scannerId}.`}
          </p>
        </div>
        {scannerId !== undefined && (
          <Link to="/activity" search={{}} className="activity-link">
            All history
          </Link>
        )}
      </div>
      <section className="panel activity-panel history-panel">
        <div className="panel-header history-panel-header">
          <div>
            <h2>Records</h2>
            <p>{items.length} loaded · Asia/Jakarta</p>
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
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search history"
              aria-label="Search history"
            />
          </label>
        </div>
        <ActivityTable items={filtered} paginated />
        {pagination.has_more && (
          <div className="table-footer">
            More records are available from the API.
            {scannerId !== undefined && (limit ?? 20) < 100 && (
              <button
                className="details-button"
                onClick={() =>
                  void navigate({
                    resetScroll: false,
                    search: (previous) => ({
                      ...previous,
                      limit: Math.min((previous.limit ?? 20) * 2, 100),
                    }),
                  })
                }
              >
                Load more
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
