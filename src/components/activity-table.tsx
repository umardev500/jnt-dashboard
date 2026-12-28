import { TableHeader } from './table-header'
import { PaginationControls } from './pagination-controls'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import type { PaginationState, SortingState } from '@tanstack/react-table'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ActivityApiItem } from '../types/activity'
import { TableIdentity } from './table-identity'
import { EmptyStateArt } from './empty-state-art'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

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
        {row.original.user.username && (
          <small>@{row.original.user.username}</small>
        )}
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

type ActivityPhoto = {
  label: string
  url: string
}

function ActivityPhotos({
  item,
  onViewPhoto,
}: {
  item: ActivityApiItem
  onViewPhoto: (photo: ActivityPhoto) => void
}) {
  const photos: ActivityPhoto[] = [
    item.checkout_photo_url
      ? { label: 'Checkout photo', url: item.checkout_photo_url }
      : null,
    item.return_photo_url
      ? { label: 'Return photo', url: item.return_photo_url }
      : null,
  ].filter((photo): photo is ActivityPhoto => photo !== null)

  if (photos.length === 0) {
    return <span className="history-photo-empty">—</span>
  }

  return (
    <div className="history-photo-list">
      {photos.map((photo) => (
        <button
          type="button"
          className="history-photo-thumb"
          key={photo.label}
          aria-label={`View ${photo.label.toLowerCase()}`}
          title={`View ${photo.label.toLowerCase()}`}
          onClick={() => onViewPhoto(photo)}
        >
          <img src={photo.url} alt="" loading="lazy" />
          <span>{photo.label === 'Checkout photo' ? 'Out' : 'Return'}</span>
        </button>
      ))}
    </div>
  )
}

function createHistoryColumns(onViewPhoto: (photo: ActivityPhoto) => void) {
  return [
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
    column.display({
      id: 'photos',
      header: 'Photos',
      cell: ({ row }) => (
        <ActivityPhotos item={row.original} onViewPhoto={onViewPhoto} />
      ),
    }),
    columns[2],
  ]
}

function ActivityPhotoLightbox({
  photo,
  onClose,
}: {
  photo: ActivityPhoto
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      className="history-photo-dialog"
      aria-label={photo.label}
      onClose={onClose}
    >
      <figure className="history-photo-preview">
        <button
          type="button"
          className="history-photo-close"
          aria-label="Close photo"
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon aria-hidden="true" />
        </button>
        <img src={photo.url} alt={photo.label} />
        <figcaption>{photo.label}</figcaption>
      </figure>
    </dialog>
  )
}

export function ActivityTable({
  items,
  paginated = false,
  pageIndex,
  pageSize,
  onPageChange,
  onPageSizeChange,
  canNextPage,
  canPreviousPage,
  currentPage,
}: {
  items: ActivityApiItem[]
  paginated?: boolean
  pageIndex?: number
  pageSize?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (size: number) => void
  canNextPage?: boolean
  canPreviousPage?: boolean
  currentPage?: number
}) {
  const [photoPreview, setPhotoPreview] = useState<ActivityPhoto | null>(null)
  const historyColumns = useMemo(
    () => createHistoryColumns(setPhotoPreview),
    [],
  )
  const [sorting, setSorting] = useState<SortingState>([])
  const [localPagination, setLocalPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const pagination = {
    pageIndex: pageIndex ?? localPagination.pageIndex,
    pageSize: pageSize ?? localPagination.pageSize,
  }
  const table = useReactTable({
    data: items,
    columns: paginated ? historyColumns : columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: (updater) => {
      const next = typeof updater === 'function' ? updater(pagination) : updater
      setLocalPagination(next)
      if (next.pageIndex !== pagination.pageIndex)
        onPageChange?.(next.pageIndex + 1)
      if (next.pageSize !== pagination.pageSize) {
        onPageSizeChange?.(next.pageSize)
      }
    },
    // Server cursor pages always render as the first local table page. Resetting
    // TanStack's page index when new rows arrive must not navigate the cursor.
    autoResetPageIndex: pageIndex === undefined,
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
          <TableHeader table={table} />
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
          <div className="activity-empty-state" role="status">
            <EmptyStateArt />
            <h3>No activity found</h3>
            <p>There are no checkout or return records matching this view.</p>
          </div>
        )}
      </div>
      {paginated && (
        <div className="pagination">
          <span className="pagination-count" aria-live="polite">
            {items.length === 0
              ? '0 records'
              : `${pagination.pageIndex * pagination.pageSize + 1}–${Math.min((pagination.pageIndex + 1) * pagination.pageSize, items.length)} of ${items.length} records`}
          </span>
          <PaginationControls
            page={currentPage ?? pagination.pageIndex + 1}
            totalPages={table.getPageCount()}
            pageSize={pagination.pageSize}
            pageSizes={[10, 20, 50]}
            onPageSizeChange={(size) =>
              onPageSizeChange
                ? onPageSizeChange(size)
                : table.setPageSize(size)
            }
            onPrevious={() =>
              onPageChange
                ? onPageChange(Math.max(1, pagination.pageIndex))
                : table.previousPage()
            }
            onNext={() =>
              onPageChange
                ? onPageChange(pagination.pageIndex + 2)
                : table.nextPage()
            }
            canPrevious={canPreviousPage ?? pagination.pageIndex > 0}
            canNext={
              canNextPage ?? pagination.pageIndex + 1 < table.getPageCount()
            }
          />
        </div>
      )}
      {photoPreview && (
        <ActivityPhotoLightbox
          photo={photoPreview}
          onClose={() => setPhotoPreview(null)}
        />
      )}
    </>
  )
}
