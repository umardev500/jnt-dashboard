import { flexRender } from '@tanstack/react-table'
import type { Table } from '@tanstack/react-table'
import {
  ChevronDownIcon,
  ChevronUpDownIcon,
  ChevronUpIcon,
} from '@heroicons/react/24/outline'

/** Render column headers consistently for all TanStack tables. */
export function TableHeader<T>({ table }: { table: Table<T> }) {
  return (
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
            const content = header.isPlaceholder
              ? null
              : flexRender(header.column.columnDef.header, header.getContext())
            return (
              <th
                key={header.id}
                scope="col"
                aria-sort={
                  !header.column.getCanSort()
                    ? undefined
                    : sorted === 'asc'
                      ? 'ascending'
                      : sorted === 'desc'
                        ? 'descending'
                        : 'none'
                }
              >
                {header.column.getCanSort() && !header.isPlaceholder ? (
                  <button
                    className="table-sort"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    {content}
                    <SortIcon aria-hidden="true" />
                  </button>
                ) : (
                  content
                )}
              </th>
            )
          })}
        </tr>
      ))}
    </thead>
  )
}
