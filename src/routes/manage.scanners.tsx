import { createFileRoute, Link, useRouterState } from '@tanstack/react-router'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { useCallback } from 'react'
import { z } from 'zod'
import { ScannerInventory } from '../components/scanner-inventory'
import { getScanners, scannerQuerySchema } from '../server/scanners'
import type { ScannerStatus } from '../types/scanner'

export const Route = createFileRoute('/manage/scanners')({
  validateSearch: scannerQuerySchema.extend({
    trail: z.array(z.string().regex(/^[A-Za-z0-9_-]+$/)).optional(),
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => getScanners({ data: {
    q: deps.q, status: deps.status, cursor: deps.cursor, limit: deps.limit ?? 10,
  } }),
  component: Page,
})

function Page() {
  const data = Route.useLoaderData()
  const { q, status, limit, cursor, trail = [] } = Route.useSearch()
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
        search: (prev) => ({ ...prev, q: value.trim() || undefined, cursor: undefined, trail: undefined }),
        replace: true,
      })
    },
    [navigate],
  )
  const updateStatus = useCallback(
    (value: ScannerStatus | undefined) => {
      void navigate({
        search: (prev) => ({ ...prev, status: value, cursor: undefined, trail: undefined }),
      })
    },
    [navigate],
  )
  const updateLimit = useCallback(
    (value: number) => {
      void navigate({
        search: (prev) => ({ ...prev, limit: value, cursor: undefined, trail: undefined }),
      })
    },
    [navigate],
  )
  const nextPage = () => {
    const lastId = data.items.at(-1)?.id
    if (!data.pagination.has_more || lastId === undefined) return
    const nextCursor = btoa(String(lastId)).replace(/=+$/, '')
    void navigate({
      search: (prev) => ({
        ...prev,
        cursor: nextCursor,
        trail: prev.cursor === undefined ? undefined : [...(prev.trail ?? []), prev.cursor],
      }),
    })
  }
  const previousPage = () => {
    void navigate({
      search: (prev) => {
        const history = prev.trail ?? []
        return {
          ...prev,
          cursor: history.at(-1),
          trail: history.length > 1 ? history.slice(0, -1) : undefined,
        }
      },
    })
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
        limit={limit ?? 10}
        onLimitChange={updateLimit}
        page={cursor === undefined ? 1 : trail.length + 2}
        hasPrevious={cursor !== undefined}
        onNextPage={nextPage}
        onPreviousPage={previousPage}
        isFetching={isFetching}
      />
    </div>
  )
}
