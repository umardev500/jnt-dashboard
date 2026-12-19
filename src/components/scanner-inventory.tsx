import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import type { SortingState } from '@tanstack/react-table'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpDownIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  EyeIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import type { Scanner, ScannerResponse, ScannerStatus } from '../types/scanner'
import { scannerStatuses } from '../types/scanner'
import { TableIdentity } from './table-identity'
import { ScannerEditDialog } from './scanner-edit-dialog'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

function statusLabel(status: string) {
  return status
    .replaceAll('_', ' ')
    .replace(/^./, (letter) => letter.toUpperCase())
}

function ScannerStatus({ status }: { status: string }) {
  const tone =
    status === 'available'
      ? 'returned'
      : status === 'in_use'
        ? 'active'
        : status === 'broken'
          ? 'broken'
          : 'maintenance'
  return (
    <span className={`status ${tone}`}>
      <i />
      {statusLabel(status)}
    </span>
  )
}

function ScannerDetails({
  scanner,
  onClose,
}: {
  scanner: Scanner
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  const details = [
    ['Asset tag', scanner.asset_tag],
    ['Model', scanner.model],
    ['Serial number', scanner.serial_number],
    ['Android ID', scanner.android_id],
    ['Manufacturer', scanner.manufacturer],
    ['Brand', scanner.brand],
    ['Device', scanner.device],
    ['Product', scanner.product],
    ['Android version', scanner.android_version],
    ['SDK version', scanner.sdk_int || null],
    ['Last used by', scanner.last_used_by?.name],
  ]
  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      className="scanner-dialog"
      onClose={onClose}
      aria-labelledby="scanner-detail-title"
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="scanner-detail-title">{scanner.name}</h2>
          <ScannerStatus status={scanner.status} />
        </div>
        <button
          aria-label="Close details"
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <dl className="scanner-detail-list">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </dialog>
  )
}

const column = createColumnHelper<Scanner>()

export function ScannerInventory({
  data,
  searchQuery,
  onSearchChange,
  status,
  onStatusChange,
  limit,
  onLimitChange,
  page,
  hasPrevious,
  onNextPage,
  onPreviousPage,
  isFetching,
}: {
  data: ScannerResponse
  searchQuery: string
  onSearchChange: (query: string) => void
  status: ScannerStatus | undefined
  onStatusChange: (status: ScannerStatus | undefined) => void
  limit: number
  onLimitChange: (limit: number) => void
  page: number
  hasPrevious: boolean
  onNextPage: () => void
  onPreviousPage: () => void
  isFetching: boolean
}) {
  const navigate = useNavigate()
  const [scanners, setScanners] = useState(data.items)
  const [editor, setEditor] = useState<{
    scanner: Scanner
    deleting: boolean
  } | null>(null)
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState(searchQuery)
  const [sorting, setSorting] = useState<SortingState>([])
  const [selected, setSelected] = useState<Scanner | null>(null)
  const [showLoading, setShowLoading] = useState(false)
  const loadingStartedAt = useRef<number | null>(null)
  useEffect(() => {
    if (isFetching) {
      if (loadingStartedAt.current === null) {
        loadingStartedAt.current = performance.now()
      }
      setShowLoading(true)
      return
    }
    if (loadingStartedAt.current === null) return
    const remaining = Math.max(0, 300 - (performance.now() - loadingStartedAt.current))
    const timeout = window.setTimeout(() => {
      loadingStartedAt.current = null
      setShowLoading(false)
    }, remaining)
    return () => window.clearTimeout(timeout)
  }, [isFetching])
  useEffect(() => {
    setScanners(data.items)
  }, [data.items])
  useEffect(() => {
    setQuery(searchQuery)
  }, [searchQuery])
  useEffect(() => {
    if (query.trim() === searchQuery) return
    const timeout = window.setTimeout(() => onSearchChange(query), 300)
    return () => window.clearTimeout(timeout)
  }, [query, searchQuery, onSearchChange])
  const items = scanners
  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Scanner',
        cell: ({ row }) => (
          <Link
            to="/activity"
            search={{ scannerId: row.original.id }}
            className="scanner-history-link"
            aria-label={`History for ${row.original.name}`}
          >
            <TableIdentity
              kind="scanner"
              title={row.original.name}
              subtitle={row.original.asset_tag}
            />
          </Link>
        ),
      }),
      column.accessor('model', {
        header: 'Model',
        cell: ({ row }) => (
          <>
            <strong>{row.original.model}</strong>
            <small>{row.original.serial_number || '—'}</small>
          </>
        ),
      }),
      column.accessor('status', {
        header: 'Status',
        cell: ({ getValue }) => <ScannerStatus status={getValue()} />,
      }),
      column.accessor((item) => item.last_used_by?.name ?? '', {
        id: 'last_used_by',
        header: 'Last used by',
        cell: ({ row }) =>
          row.original.last_used_by ? (
            <>
              <strong>{row.original.last_used_by.name}</strong>
              <small>@{row.original.last_used_by.username}</small>
            </>
          ) : (
            <small>—</small>
          ),
      }),
      column.display({
        id: 'details',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="scanner-row-actions">
            <button
              className="scanner-action-icon"
              aria-label={`View ${row.original.name} details`}
              title="View details"
              onClick={() => setSelected(row.original)}
            >
              <EyeIcon />
            </button>
            <button
              className="scanner-action-icon"
              aria-label={`Edit ${row.original.name}`}
              title="Edit scanner"
              onClick={() =>
                setEditor({ scanner: row.original, deleting: false })
              }
            >
              <PencilSquareIcon />
            </button>
            <button
              className="scanner-action-icon danger"
              aria-label={`Delete ${row.original.name}`}
              title="Delete scanner"
              onClick={() =>
                setEditor({ scanner: row.original, deleting: true })
              }
            >
              <TrashIcon />
            </button>
          </div>
        ),
      }),
    ],
    [],
  )
  const table = useReactTable({
    data: items,
    columns,
    state: { sorting, pagination: { pageIndex: page - 1, pageSize: limit } },
    manualPagination: true,
    onSortingChange: setSorting,
    getRowId: (item) => String(item.id),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })
  return (
    <section className="panel activity-panel scanner-inventory-panel">
      <div className="panel-header scanner-inventory-header">
        <div>
          <h2>Scanner inventory</h2>
          <p>Select a scanner to view its history.</p>
        </div>
        <span className="scanner-loaded-count">{scanners.length} loaded</span>
      </div>
      <div className="activity-toolbar scanner-inventory-toolbar">
        <label className="search-input">
          <MagnifyingGlassIcon aria-hidden="true" />
          <input
            placeholder="Search scanners"
            aria-label="Search scanners"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {showLoading && (
            <span className="scanner-search-spinner" role="status" aria-label="Loading scanners" />
          )}
        </label>
        <select
          className="inventory-filter"
          aria-label="Filter scanner status"
          value={status ?? 'all'}
          onChange={(event) =>
            onStatusChange(
              event.target.value === 'all'
                ? undefined
                : (event.target.value as ScannerStatus),
            )
          }
        >
          <option value="all">All statuses</option>
          {scannerStatuses.map((value) => (
            <option key={value} value={value}>
              {statusLabel(value)}
            </option>
          ))}
        </select>
      </div>
      {notice && (
        <p className="scanner-preview-notice" role="status">
          {notice}
        </p>
      )}
      <div className="table-scroll scanner-table-scroll">
        <table>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={
                      header.column.getCanSort()
                        ? header.column.getIsSorted() === 'asc'
                          ? 'ascending'
                          : header.column.getIsSorted() === 'desc'
                            ? 'descending'
                            : 'none'
                        : undefined
                    }
                  >
                    {header.column.getCanSort() ? (
                      <button
                        className="table-sort"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        {header.column.getIsSorted() === 'asc' ? (
                          <ChevronUpIcon aria-hidden="true" />
                        ) : header.column.getIsSorted() === 'desc' ? (
                          <ChevronDownIcon aria-hidden="true" />
                        ) : (
                          <ChevronUpDownIcon aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="scanner-history-row"
                onClick={(event) => {
                  if (
                    event.target instanceof Element &&
                    event.target.closest('a, button, input, select')
                  )
                    return
                  void navigate({
                    to: '/activity',
                    search: { scannerId: row.original.id },
                  })
                }}
              >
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
          <p className="empty">No scanners found.</p>
        )}
      </div>
      <div className="pagination">
        <span>
          {items.length} scanners loaded
        </span>
        <div className="pagination-controls">
          <label className="page-size">
            Rows per page
            <select
              value={limit}
              onChange={(event) => {
                onLimitChange(Number(event.target.value))
              }}
            >
              {Array.from(new Set([10, 20, 50, 100, limit])).sort((a, b) => a - b).map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <span className="page-number">
            Page {page}
          </span>
          <button
            aria-label="Previous page"
            disabled={!hasPrevious || isFetching}
            onClick={onPreviousPage}
          >
            <ChevronLeftIcon />
          </button>
          <button
            aria-label="Next page"
            disabled={!data.pagination.has_more || data.items.length === 0 || isFetching}
            onClick={onNextPage}
          >
            <ChevronRightIcon />
          </button>
        </div>
      </div>
      {selected && (
        <ScannerDetails scanner={selected} onClose={() => setSelected(null)} />
      )}
      {editor && (
        <ScannerEditDialog
          key={`${editor.scanner.id}-${editor.deleting}`}
          scanner={editor.scanner}
          deleting={editor.deleting}
          onClose={() => setEditor(null)}
          onSave={(updated) => {
            setScanners((current) =>
              current.map((item) => (item.id === updated.id ? updated : item)),
            )
            setEditor(null)
            setNotice('Scanner updated in the local preview.')
          }}
          onDelete={() => {
            const id = editor.scanner.id
            setScanners((current) => current.filter((item) => item.id !== id))
            setEditor(null)
            setNotice('Scanner removed from the local preview.')
          }}
        />
      )}
    </section>
  )
}
