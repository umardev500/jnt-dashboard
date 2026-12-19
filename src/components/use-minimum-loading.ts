import { useEffect, useRef, useState } from 'react'

/** Keep a short request from making the loading indicator flash. */
export function useMinimumLoading(isFetching: boolean, minimumMs = 300) {
  const [visible, setVisible] = useState(false)
  const startedAt = useRef<number | null>(null)

  useEffect(() => {
    if (isFetching) {
      startedAt.current ??= performance.now()
      setVisible(true)
      return
    }
    if (startedAt.current === null) return

    const remaining = Math.max(
      0,
      minimumMs - (performance.now() - startedAt.current),
    )
    const timeout = window.setTimeout(() => {
      startedAt.current = null
      setVisible(false)
    }, remaining)
    return () => window.clearTimeout(timeout)
  }, [isFetching, minimumMs])

  return visible
}
