import { ScannerDetails, statusLabel } from './scanner-details'
import { useScannerColumns } from './scanner-columns'
import type { ScannerEditor } from './scanner-columns'
import { TableHeader } from './table-header'
import { PaginationControls } from './pagination-controls'
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import type { SortingState } from '@tanstack/react-table'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { useEffect, useState } from 'react'
import { useMinimumLoading } from './use-minimum-loading'
import { useDebouncedSearch } from './use-debounced-search'
import { useNavigate } from '@tanstack/react-router'
import type { Scanner, ScannerResponse, ScannerStatus } from '../types/scanner'
import { scannerStatuses } from '../types/scanner'
import { ScannerEditDialog } from './scanner-edit-dialog'
import { ScannerStatusDialog } from './scanner-status-dialog'
import { startScannerMaintenance, updateScannerStatus } from '../server/scanners'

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
  const [editor, setEditor] = useState<ScannerEditor | null>(null)
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useDebouncedSearch(searchQuery, onSearchChange)
  const [sorting, setSorting] = useState<SortingState>([])
  const [selected, setSelected] = useState<Scanner | null>(null)
  const [statusScanner, setStatusScanner] = useState<Scanner | null>(null)
  const showLoading = useMinimumLoading(isFetching)
  useEffect(() => {
    // A new API page replaces any local preview edits.
    setScanners(data.items)
  }, [data.items])
  const items = scanners
  const columns = useScannerColumns(setSelected, setEditor, setStatusScanner)
  const table = useReactTable({
    data: items,
    columns,
    state: { sorting, pagination: { pageIndex: page - 1, pageSize: limit } },
    // The API returns one cursor page at a time. Sorting applies to that page.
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
            <span
              className="scanner-search-spinner"
              role="status"
              aria-label="Loading scanners"
            />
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
          <TableHeader table={table} />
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
        <span>{items.length} scanners loaded</span>
        <PaginationControls
          page={page}
          pageSize={limit}
          pageSizes={Array.from(new Set([10, 20, 50, 100, limit])).sort(
            (a, b) => a - b,
          )}
          sizeLabel="Rows per page"
          onPageSizeChange={onLimitChange}
          onPrevious={onPreviousPage}
          onNext={onNextPage}
          canPrevious={hasPrevious && !isFetching}
          canNext={
            data.pagination.has_more && data.items.length > 0 && !isFetching
          }
        />
      </div>
      {selected && (
        <ScannerDetails scanner={selected} onClose={() => setSelected(null)} />
      )}
      {statusScanner && (
        <ScannerStatusDialog
          key={statusScanner.id}
          scanner={statusScanner}
          onClose={() => setStatusScanner(null)}
          onSave={async (change) => {
            if (change.status === 'maintenance') {
              await startScannerMaintenance({
                data: { id: statusScanner.id, issue: change.issue },
              })
            } else {
              await updateScannerStatus({
                data: { id: statusScanner.id, status: change.status },
              })
            }
            setScanners((current) =>
              current
                .map((item) =>
                  item.id === statusScanner.id
                    ? {
                        ...item,
                        status: change.status,
                        issue:
                          change.status === 'maintenance' ? change.issue : null,
                      }
                    : item,
                )
                .filter(
                  (item) => status === undefined || item.status === status,
                ),
            )
            setStatusScanner(null)
            setNotice('Scanner status updated.')
          }}
        />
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
