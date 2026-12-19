import { useEffect, useState } from 'react'

/** Keep input responsive while updating the URL after the user pauses typing. */
export function useDebouncedSearch(
  search: string,
  onSearchChange: (value: string) => void,
  delayMs = 300,
) {
  const [query, setQuery] = useState(search)

  useEffect(() => {
    setQuery(search)
  }, [search])

  useEffect(() => {
    if (query.trim() === search) return
    const timeout = window.setTimeout(() => onSearchChange(query), delayMs)
    return () => window.clearTimeout(timeout)
  }, [query, search, onSearchChange, delayMs])

  return [query, setQuery] as const
}
