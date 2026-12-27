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
import { ArrowPathIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { useEffect, useState } from 'react'
import { useMinimumLoading } from './use-minimum-loading'
import { useDebouncedSearch } from './use-debounced-search'
import { useNavigate } from '@tanstack/react-router'
import type { Scanner, ScannerResponse, ScannerStatus } from '../types/scanner'
import { scannerStatuses } from '../types/scanner'
import { ScannerEditDialog } from './scanner-edit-dialog'
import { ScannerStatusDialog } from './scanner-status-dialog'
import { EmptyStateArt } from './empty-state-art'
import toast from 'react-hot-toast'
import {
  deleteScanner,
  hardDeleteScanner,
  updateScanner,
  restoreScanner,
  startScannerMaintenance,
  updateScannerStatus,
} from '../server/scanners'

export function ScannerInventory({
  data,
  searchQuery,
  onSearchChange,
  status,
  onStatusChange,
  limit,
  onLimitChange,
  showDeleted,
  onShowDeletedChange,
  page,
  hasPrevious,
  onNextPage,
  onPreviousPage,
  onRefresh,
  isFetching,
}: {
  data: ScannerResponse
  searchQuery: string
  onSearchChange: (query: string) => void
  status: ScannerStatus | undefined
  onStatusChange: (status: ScannerStatus | undefined) => void
  limit: number
  onLimitChange: (limit: number) => void
  showDeleted: boolean
  onShowDeletedChange: (show: boolean) => void
  page: number
  hasPrevious: boolean
  onNextPage: () => void
  onPreviousPage: () => void
  onRefresh: () => Promise<unknown> | void
  isFetching: boolean
}) {
  const navigate = useNavigate()
  const [scanners, setScanners] = useState(data.items)
  const [editor, setEditor] = useState<ScannerEditor | null>(null)
  const [query, setQuery] = useDebouncedSearch(searchQuery, onSearchChange)
  const [selectedStatus, setSelectedStatus] = useState(status ?? 'all')
  const [sorting, setSorting] = useState<SortingState>([])
  const [selected, setSelected] = useState<Scanner | null>(null)
  const [statusScanner, setStatusScanner] = useState<Scanner | null>(null)
  const showLoading = useMinimumLoading(isFetching)
  useEffect(() => {
    // A new API page replaces any local preview edits.
    setScanners(data.items)
  }, [data.items])
  useEffect(() => {
    setSelectedStatus(status ?? 'all')
  }, [status])
  const items = scanners
  const columns = useScannerColumns(
    setSelected,
    setEditor,
    setStatusScanner,
    showDeleted,
    async (scanner) => {
      await restoreScanner({ data: { id: scanner.id } })
      setScanners((current) => current.filter((item) => item.id !== scanner.id))
      toast.success('Scanner restored')
    },
  )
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
        <div className="scanner-inventory-header-actions">
          <button
            type="button"
            className="refresh-button"
            disabled={isFetching}
            aria-label={
              showLoading ? 'Refreshing scanners' : 'Refresh scanners'
            }
            onClick={onRefresh}
          >
            {showLoading ? (
              <span className="activity-refresh-spinner" aria-hidden="true" />
            ) : (
              <ArrowPathIcon aria-hidden="true" />
            )}
            {showLoading ? 'Refreshing' : 'Refresh'}
          </button>
          <span className="scanner-loaded-count">{scanners.length} loaded</span>
        </div>
      </div>
      <div className="activity-toolbar scanner-inventory-toolbar">
        <div className="scanner-toolbar-filters">
          <label className="search-input">
            <MagnifyingGlassIcon aria-hidden="true" />
            <input
              placeholder="Search scanners"
              aria-label="Search scanners"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <select
            className="inventory-filter"
            aria-label="Filter scanner status"
            value={selectedStatus}
            onChange={(event) => {
              const value = event.target.value
              setSelectedStatus(value)
              onStatusChange(
                value === 'all' ? undefined : (value as ScannerStatus),
              )
            }}
          >
            <option value="all">All statuses</option>
            {scannerStatuses.map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        </div>
        <label className="scanner-deleted-toggle">
          <input
            type="checkbox"
            checked={showDeleted}
            onChange={(event) => onShowDeletedChange(event.target.checked)}
          />
          <span>Show deleted</span>
        </label>
      </div>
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
                    search: { scanner_id: row.original.id },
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
          <div className="activity-empty-state" role="status">
            <EmptyStateArt />
            <h3>No scanners found</h3>
            <p>No scanners match your current search or filters.</p>
          </div>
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
          canNext={data.meta.has_more && data.items.length > 0 && !isFetching}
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
            toast.success('Scanner status updated')
          }}
        />
      )}
      {editor && (
        <ScannerEditDialog
          key={`${editor.scanner.id}-${editor.deleting}`}
          scanner={editor.scanner}
          deleting={editor.deleting || editor.restoring === true}
          onClose={() => setEditor(null)}
          onSave={async (updated) => {
            await updateScanner({
              data: {
                id: updated.id,
                name: updated.name,
                asset_tag: updated.asset_tag,
                model: updated.model,
                serial_number: updated.serial_number,
              },
            })
            setScanners((current) =>
              current.map((item) => (item.id === updated.id ? updated : item)),
            )
            toast.success('Scanner updated')
          }}
          restoring={editor.restoring}
          hardDeleting={editor.hardDeleting}
          onDelete={async () => {
            const id = editor.scanner.id
            if (editor.hardDeleting) {
              await hardDeleteScanner({ data: { id } })
            } else if (editor.restoring) {
              await restoreScanner({ data: { id } })
            } else {
              await deleteScanner({ data: { id } })
            }
            setScanners((current) => current.filter((item) => item.id !== id))
            setEditor(null)
            toast.success(
              editor.hardDeleting
                ? 'Scanner permanently deleted'
                : editor.restoring
                  ? 'Scanner restored'
                  : 'Scanner deleted',
            )
          }}
        />
      )}
    </section>
  )
}
