import { useEffect, useRef } from 'react'
import { Toaster } from 'react-hot-toast'

export function PersistentToaster() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = host.current
    if (!element || typeof element.showPopover !== 'function') return

    function promoteAboveDialogs() {
      const layer = host.current
      if (!layer || !document.querySelector('dialog[open]')) return
      try {
        if (layer.matches(':popover-open')) layer.hidePopover()
        layer.showPopover()
      } catch {
        // Leave the persistent toaster available if popover promotion is unsupported.
      }
    }

    try {
      element.showPopover()
    } catch {
      return
    }

    const observer = new MutationObserver(promoteAboveDialogs)
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ['open'],
    })

    return () => {
      observer.disconnect()
      if (element.matches(':popover-open')) element.hidePopover()
    }
  }, [])

  return (
    <div ref={host} className="persistent-toast-layer" popover="manual">
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: '12px',
            background: '#252938',
            color: '#fff',
            boxShadow: '0 8px 28px #171a2b26',
          },
        }}
      />
    </div>
  )
}
