import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeftIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { useState } from 'react'
import { ActivityTable } from '../components/activity-table'
import { getActivity } from '../server/activity'

export const Route = createFileRoute('/activity')({
  loader: () => getActivity(),
  component: ActivityPage,
})

function ActivityPage() {
  const items = Route.useLoaderData()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'active' | 'returned'>('all')
  const search = query.trim().toLowerCase()
  const filtered = items.filter((item) => {
    const matchesStatus =
      filter === 'all' ||
      (filter === 'returned' ? !!item.returned_at : !item.returned_at)
    const matchesSearch = [item.asset_tag, item.user_name, item.username].some(
      (value) => value.toLowerCase().includes(search),
    )
    return matchesStatus && matchesSearch
  })

  return (
    <div className="activity-view">
      <Link to="/" className="back-link">
        <ArrowLeftIcon />
        Back to overview
      </Link>
      <div className="page-heading">
        <div>
          <h1>Activity</h1>
          <p>Browse scanner checkout records.</p>
        </div>
      </div>
      <section className="panel activity-panel">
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
              placeholder="Search activity"
              aria-label="Search activity"
            />
          </label>
        </div>
        <ActivityTable items={filtered} paginated />
      </section>
    </div>
  )
}
