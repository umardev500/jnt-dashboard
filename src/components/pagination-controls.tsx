import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'

type PaginationControlsProps = {
  page: number
  totalPages?: number
  pageSize: number
  pageSizes: number[]
  onPageSizeChange: (size: number) => void
  onPrevious: () => void
  onNext: () => void
  canPrevious: boolean
  canNext: boolean
  sizeClassName?: string
  sizeLabel?: string
}

/** Cursor-based tables omit totalPages when the API has no total count. */
export function PaginationControls({
  page,
  totalPages,
  pageSize,
  pageSizes,
  onPageSizeChange,
  onPrevious,
  onNext,
  canPrevious,
  canNext,
  sizeClassName = 'page-size',
  sizeLabel = 'Rows',
}: PaginationControlsProps) {
  return (
    <div className="pagination-controls">
      <label className={sizeClassName}>
        {sizeLabel}
        <select
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          {pageSizes.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>
      <span className="page-number">
        Page {page}
        {totalPages !== undefined ? ` of ${Math.max(1, totalPages)}` : ''}
      </span>
      <button
        aria-label="Previous page"
        disabled={!canPrevious}
        onClick={onPrevious}
      >
        <ChevronLeftIcon aria-hidden="true" />
      </button>
      <button aria-label="Next page" disabled={!canNext} onClick={onNext}>
        <ChevronRightIcon aria-hidden="true" />
      </button>
    </div>
  )
}
