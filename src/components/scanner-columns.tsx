import { createColumnHelper } from '@tanstack/react-table'
import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowPathIcon,
  PencilSquareIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import type { Scanner } from '../types/scanner'
import { TableIdentity } from './table-identity'
import { ScannerStatusBadge } from './scanner-details'
import { ScannerRowMenu } from './scanner-row-menu'
import { Can } from './permission-guards'

export type ScannerEditor = {
  scanner: Scanner
  deleting: boolean
  restoring?: boolean
  hardDeleting?: boolean
}

const column = createColumnHelper<Scanner>()

export function useScannerColumns(
  setSelected: (scanner: Scanner) => void,
  setEditor: (editor: ScannerEditor) => void,
  setStatusScanner: (scanner: Scanner) => void,
  showDeleted: boolean,
  onRestore: (scanner: Scanner) => void,
) {
  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Scanner',
        cell: ({ row }) => (
          <Link
            to="/activity"
            search={{ scanner_id: row.original.id }}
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
        cell: ({ getValue }) => <ScannerStatusBadge status={getValue()} />,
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
            <Can
              I="scanners.update"
              mode="disable"
              tooltip="Requires scanners.update"
            >
              <button
                className="scanner-action-icon edit"
                aria-label={`Edit ${row.original.name}`}
                title="Edit scanner"
                onClick={() =>
                  setEditor({ scanner: row.original, deleting: false })
                }
              >
                <PencilSquareIcon />
              </button>
            </Can>
            {showDeleted ? (
              <Can
                I="scanners.delete"
                mode="disable"
                tooltip="Requires scanners.delete"
              >
                <button
                  className="scanner-action-icon edit"
                  aria-label={`Restore ${row.original.name}`}
                  title="Restore scanner"
                  onClick={() =>
                    setEditor({
                      scanner: row.original,
                      deleting: false,
                      restoring: true,
                    })
                  }
                >
                  <ArrowPathIcon />
                </button>
              </Can>
            ) : (
              <Can
                I="scanners.delete"
                mode="disable"
                tooltip="Requires scanners.delete"
              >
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
              </Can>
            )}
            <ScannerRowMenu
              scanner={row.original}
              showDeleted={showDeleted}
              onHardDelete={() =>
                setEditor({
                  scanner: row.original,
                  deleting: true,
                  hardDeleting: true,
                })
              }
              onView={() => setSelected(row.original)}
              onSetStatus={() => setStatusScanner(row.original)}
            />
          </div>
        ),
      }),
    ],
    [setSelected, setEditor, setStatusScanner, showDeleted, onRestore],
  )
  return columns
}
