import { createFileRoute, Link, useRouterState } from '@tanstack/react-router'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { useCallback } from 'react'
import { z } from 'zod'
import { ScannerInventory } from '../components/scanner-inventory'
import { getScanners } from '../server/scanners'
import {
  DEFAULT_SCANNER_LIMIT,
  scannerCursorSchema,
  scannerQuerySchema,
} from '../lib/scanner-query'
import {
  encodeScannerCursor,
  nextScannerCursor,
  previousScannerCursor,
} from '../lib/scanner-cursor'
import type { ScannerStatus } from '../types/scanner'

export const Route = createFileRoute('/manage/scanners')({
  validateSearch: scannerQuerySchema.extend({
    trail: z.array(scannerCursorSchema).optional(),
  }),
  // Cursor history is for navigation only and does not affect the API request.
  loaderDeps: ({ search: { q, status, cursor, limit, deleted } }) => ({
    q,
    status,
    cursor,
    limit: limit ?? DEFAULT_SCANNER_LIMIT,
    deleted,
  }),
  loader: ({ deps }) => getScanners({ data: deps }),
  component: Page,
})

function Page() {
  const data = Route.useLoaderData()
  const { q, status, limit, cursor, trail = [], deleted } = Route.useSearch()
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
          trail: undefined,
        }),
        replace: true,
      })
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
          trail: undefined,
        }),
      })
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
          trail: undefined,
        }),
      })
    },
    [navigate],
  )
  const nextPage = () => {
    const lastId = data.items.at(-1)?.id
    if (!data.pagination.has_more || lastId === undefined) return
    const nextCursor = encodeScannerCursor(lastId)
    void navigate({
      resetScroll: false,
      search: (prev) => ({
        ...prev,
        ...nextScannerCursor(nextCursor, prev.cursor, prev.trail),
      }),
    })
  }
  const previousPage = () => {
    void navigate({
      resetScroll: false,
      search: (prev) => {
        return {
          ...prev,
          ...previousScannerCursor(prev.trail),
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
        limit={limit ?? DEFAULT_SCANNER_LIMIT}
        onLimitChange={updateLimit}
        showDeleted={deleted ?? false}
        onShowDeletedChange={(show) =>
          void navigate({
            resetScroll: false,
            search: (prev) => ({
              ...prev,
              deleted: show ? true : undefined,
              cursor: undefined,
              trail: undefined,
            }),
          })
        }
        page={cursor === undefined ? 1 : trail.length + 2}
        hasPrevious={cursor !== undefined}
        onNextPage={nextPage}
        onPreviousPage={previousPage}
        isFetching={isFetching}
      />
    </div>
  )
}
