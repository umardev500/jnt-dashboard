import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import type { PaginationState, SortingState } from '@tanstack/react-table'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpDownIcon,
  ChevronUpIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline'
import { useState } from 'react'
import type { ActivityApiItem } from '../types/activity'
import { TableIdentity } from './table-identity'

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
})

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
}

const historyDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
})
const historyTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Asia/Jakarta',
})

function HistoryDate({ value }: { value?: string | null }) {
  const date = value ? new Date(value) : null
  if (!value || !date || Number.isNaN(date.getTime())) {
    return (
      <span className="history-date-empty" aria-label="No timestamp">
        —
      </span>
    )
  }
  return (
    <time className="history-date" dateTime={value}>
      <span>{historyDateFormatter.format(date)}</span>
      <small>{historyTimeFormatter.format(date)}</small>
    </time>
  )
}

const column = createColumnHelper<ActivityApiItem>()
const columns = [
  column.accessor('asset_tag', {
    header: 'Scanner',
    cell: ({ row }) => (
      <TableIdentity
        kind="scanner"
        title={row.original.asset_tag}
        subtitle={formatDate(row.original.checked_out_at)}
      />
    ),
  }),
  column.accessor((item) => item.user.name, {
    id: 'user_name',
    header: 'Checked out by',
    cell: ({ row }) => (
      <>
        <strong>{row.original.user.name}</strong>
        <small>@{row.original.user.username}</small>
      </>
    ),
  }),
  column.accessor((item) => (item.returned_at ? 'Returned' : 'In use'), {
    id: 'status',
    header: 'Status',
    cell: ({ getValue }) => {
      const status = getValue()
      return (
        <span
          className={`status ${status === 'Returned' ? 'returned' : 'active'}`}
        >
          <i />
          {status}
        </span>
      )
    },
  }),
]

const historyColumns = [
  column.accessor('asset_tag', {
    header: 'Scanner',
    cell: ({ row }) => (
      <TableIdentity
        kind="scanner"
        title={row.original.asset_tag}
        subtitle={`Scanner #${row.original.scanner_id}`}
      />
    ),
  }),
  columns[1],
  column.accessor('checked_out_at', {
    header: 'Checked out',
    cell: ({ getValue }) => <HistoryDate value={getValue()} />,
  }),
  column.accessor((item) => item.returned_at ?? '', {
    id: 'returned_at',
    header: 'Returned',
    cell: ({ getValue }) => <HistoryDate value={getValue()} />,
  }),
  columns[2],
]

export function ActivityTable({
  items,
  paginated = false,
}: {
  items: ActivityApiItem[]
  paginated?: boolean
}) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const table = useReactTable({
    data: items,
    columns: paginated ? historyColumns : columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getRowId: (item) => String(item.id),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: paginated ? getPaginationRowModel() : undefined,
  })

  return (
    <>
      <div
        className={
          paginated ? 'table-scroll history-table-scroll' : 'table-scroll'
        }
      >
        <table>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  const SortIcon =
                    sorted === 'asc'
                      ? ChevronUpIcon
                      : sorted === 'desc'
                        ? ChevronDownIcon
                        : ChevronUpDownIcon
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : 'none'
                      }
                    >
                      <button
                        className="table-sort"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        <SortIcon aria-hidden="true" />
                      </button>
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {table.getRowModel().rows.length === 0 && (
          <p className="empty">No activity found.</p>
        )}
      </div>
      {paginated && (
        <div className="pagination">
          <span className="pagination-count" aria-live="polite">
            {items.length === 0
              ? '0 records'
              : `${pagination.pageIndex * pagination.pageSize + 1}–${Math.min((pagination.pageIndex + 1) * pagination.pageSize, items.length)} of ${items.length} records`}
          </span>
          <div className="pagination-controls">
            <label className="page-size">
              Rows
              <select
                value={pagination.pageSize}
                onChange={(event) =>
                  table.setPageSize(Number(event.target.value))
                }
              >
                {[10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <span className="page-number">
              Page {pagination.pageIndex + 1} of{' '}
              {Math.max(1, table.getPageCount())}
            </span>
            <button
              aria-label="Previous page"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeftIcon />
            </button>
            <button
              aria-label="Next page"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <ChevronRightIcon />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
