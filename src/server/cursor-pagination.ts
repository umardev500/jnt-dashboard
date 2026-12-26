import { MAX_API_PAGE_LIMIT } from '../lib/pagination'

export const DEFAULT_CURSOR_PAGE_LIMIT = String(MAX_API_PAGE_LIMIT)
/** Prevents malformed upstream cursor metadata from causing unbounded requests. */
export const MAX_CURSOR_PAGES = 100

/** Minimal page shape required by the shared cursor traversal. */
interface CursorPage<T> {
  items: T[]
  meta: {
    has_more: boolean
    next_cursor?: string
  }
}

/**
 * Collects every item from a cursor-based API using a page-fetch callback.
 *
 * Repeated cursors and excessive page counts fail explicitly so malformed
 * pagination metadata cannot leave the server request running indefinitely.
 *
 * @param fetchPage Fetches one page for the supplied cursor.
 * @param resourceName Resource name used in pagination errors.
 * @returns All items in the order returned by the API.
 */
export async function fetchAllCursorPages<T>(
  fetchPage: (cursor?: string) => Promise<CursorPage<T>>,
  resourceName: string,
): Promise<T[]> {
  const items: T[] = []
  const seenCursors = new Set<string>()
  let cursor: string | undefined

  for (let page = 0; page < MAX_CURSOR_PAGES; page++) {
    const result = await fetchPage(cursor)
    items.push(...result.items)

    const nextCursor = result.meta.next_cursor
    if (!result.meta.has_more || !nextCursor) {
      return items
    }

    if (seenCursors.has(nextCursor)) {
      throw new Error(`${resourceName} pagination returned a repeated cursor`)
    }

    seenCursors.add(nextCursor)
    cursor = nextCursor
  }

  throw new Error(
    `${resourceName} pagination exceeded the maximum number of pages`,
  )
}
