import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import {
  ArrowPathIcon,
  ArrowRightOnRectangleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  QrCodeIcon,
  UsersIcon,
} from '@heroicons/react/24/outline'
import { useState } from 'react'
import { ScannerChart } from '../components/scanner-chart'
import { ActivityTable } from '../components/activity-table'
import { getOverview } from '../server/overview'
import { toActivityItem } from '../types/activity'
import { requirePermission } from '../lib/permission-guard'

export const Route = createFileRoute('/')({
  beforeLoad: ({ context }) =>
    requirePermission(
      context.authProfile,
      'dashboard.read',
      context.authProfileError,
    ),
  loader: () => getOverview(),
  component: Overview,
})

function Overview() {
  const data = Route.useLoaderData()
  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)
  const availability =
    data.scanners.total > 0
      ? Math.round((data.scanners.available / data.scanners.total) * 100)
      : 0
  const metrics = [
    {
      label: 'Total scanners',
      value: data.scanners.total,
      icon: QrCodeIcon,
      hint: 'Registered devices',
      tone: 'violet',
    },
    {
      label: 'Available',
      value: data.scanners.available,
      icon: CheckCircleIcon,
      hint: `${availability}% of scanner fleet`,
      tone: 'green',
    },
    {
      label: 'Active checkouts',
      value: data.usage.active_checkouts,
      icon: ArrowRightOnRectangleIcon,
      hint: 'Currently checked out',
      tone: 'blue',
    },
    {
      label: 'Total users',
      value: data.users.total,
      icon: UsersIcon,
      hint: 'Registered users',
      tone: 'violet',
    },
  ]

  async function refresh() {
    const startedAt = performance.now()
    setRefreshing(true)
    try {
      await router.invalidate()
    } finally {
      const remaining = Math.max(0, 250 - (performance.now() - startedAt))
      if (remaining)
        await new Promise((resolve) => window.setTimeout(resolve, remaining))
      setRefreshing(false)
    }
  }

  return (
    <div className="overview">
      <div className="page-heading">
        <div>
          <h1>Overview</h1>
          <p>Monitor your scanners and checkout activity.</p>
        </div>
        <button
          className="refresh-button"
          onClick={refresh}
          disabled={refreshing}
        >
          {refreshing ? (
            <span className="activity-refresh-spinner" aria-hidden="true" />
          ) : (
            <ArrowPathIcon aria-hidden="true" />
          )}
          {refreshing ? 'Refreshing' : 'Refresh'}
        </button>
      </div>

      <section className="metric-grid" aria-label="Workspace summary">
        {metrics.map((metric) => (
          <article className={`metric ${metric.tone}`} key={metric.label}>
            <svg
              className="metric-art"
              viewBox="0 0 120 76"
              fill="none"
              aria-hidden="true"
            >
              <g strokeLinecap="round">
                {Array.from({ length: 8 }, (_, index) => (
                  <path
                    key={index}
                    d={`M -12 ${45 + index * 5} C 18 ${12 + index * 5}, 39 ${9 + index * 5}, 65 ${27 + index * 5} S 105 ${54 + index * 5}, 138 ${14 + index * 5}`}
                  />
                ))}
              </g>
              <g fill="currentColor" stroke="none">
                <circle cx="34" cy="11" r="1.5" />
                <circle cx="47" cy="7" r="2" />
                <circle cx="61" cy="11" r="1.4" />
                <circle cx="76" cy="17" r="1.8" />
              </g>
            </svg>
            <div className="metric-top">
              <h2>{metric.label}</h2>
              <span className={`metric-icon ${metric.tone}`} aria-hidden="true">
                <metric.icon />
              </span>
            </div>
            <div className="metric-value">
              {metric.value.toLocaleString('en-US')}
            </div>
            <p className="metric-hint">{metric.hint}</p>
          </article>
        ))}
      </section>

      <div className="detail-grid">
        <section className="panel activity-panel">
          <div className="panel-header activity-header">
            <div>
              <h2>Recent activity</h2>
              <p>Latest scanner checkout records</p>
            </div>
            <Link to="/activity" className="activity-link">
              View activity <ArrowRightIcon />
            </Link>
          </div>
          <ActivityTable items={data.recent_activity.map(toActivityItem)} />
          <div className="table-footer">
            {data.usage.total_records.toLocaleString('en-US')} total records
          </div>
        </section>
        <ScannerChart scanners={data.scanners} />
      </div>
    </div>
  )
}
