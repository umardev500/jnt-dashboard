import { Link } from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  RectangleGroupIcon,
} from '@heroicons/react/24/outline'
import { useState } from 'react'
import type { OverviewResponse } from '../types/overview'

type Section = 'scanners' | 'users' | 'roles' | 'permissions'

const descriptions: Record<Section, string> = {
  scanners: 'Browse scanners seen in recent checkout activity.',
  users: 'Browse users seen in recent checkout activity.',
  roles: 'View the roles area of your workspace.',
  permissions: 'View the permissions area of your workspace.',
}

export function ManagementView({
  section,
  overview,
}: {
  section: Section
  overview: OverviewResponse
}) {
  const [query, setQuery] = useState('')
  const title = section[0].toUpperCase() + section.slice(1)
  const items =
    section === 'scanners'
      ? [
          ...new Map(
            overview.recent_activity.map((item) => [
              item.scanner_id,
              {
                id: item.scanner_id,
                name: item.asset_tag,
                detail: `Scanner #${item.scanner_id}`,
              },
            ]),
          ).values(),
        ]
      : section === 'users'
        ? [
            ...new Map(
              overview.recent_activity.map((item) => [
                item.user.id,
                {
                  id: item.user.id,
                  name: item.user.name,
                  detail: item.user.username ? `@${item.user.username}` : '',
                },
              ]),
            ).values(),
          ]
        : []
  const filtered = items.filter((item) =>
    `${item.name} ${item.detail}`
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  )

  return (
    <div className="management-view">
      <Link to="/" className="back-link">
        <ArrowLeftIcon />
        Back to overview
      </Link>
      <div className="management-title">
        <div className="hero-kicker">
          <span />
          Workspace
        </div>
        <h1>{title}</h1>
        <p>{descriptions[section]}</p>
      </div>
      <section className="panel management-panel">
        <div className="panel-header">
          <div>
            <h2>{title}</h2>
            <p>
              {section === 'scanners' || section === 'users'
                ? 'From recent activity'
                : 'Workspace directory'}
            </p>
          </div>
          {items.length > 0 && (
            <label className="search-input">
              <MagnifyingGlassIcon />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search"
                aria-label={`Search ${section}`}
              />
            </label>
          )}
        </div>
        {filtered.length > 0 ? (
          <div className="directory-list">
            {filtered.map((item) => (
              <div className="directory-item" key={item.id}>
                <span className="directory-icon">
                  <RectangleGroupIcon />
                </span>
                <div>
                  <strong>{item.name}</strong>
                  <small>{item.detail}</small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="directory-empty">
            <RectangleGroupIcon />
            <strong>
              {query ? 'No matching results' : 'No directory data available'}
            </strong>
            <p>
              {query
                ? 'Try a different search.'
                : 'This area needs a directory data source to display records.'}
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
