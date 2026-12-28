import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ClockIcon,
  EllipsisVerticalIcon,
  EyeIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import type { DirectoryUser } from '../types/user'
import { Can } from './permission-guards'

export function UserRowMenu({
  user,
  onView,
  showDeleted,
  onHardDelete,
  onManageSessions,
}: {
  user: DirectoryUser
  onView: () => void
  showDeleted: boolean
  onHardDelete: () => void
  onManageSessions: () => void
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })

  function close(restoreFocus = true) {
    setOpen(false)
    if (restoreFocus) trigger.current?.focus()
  }

  useLayoutEffect(() => {
    if (!open) return
    function placeMenu() {
      if (!trigger.current || !menu.current) return
      const anchor = trigger.current.getBoundingClientRect()
      const { width, height } = menu.current.getBoundingClientRect()
      const below = anchor.bottom + 4
      setPosition({
        left: Math.max(
          8,
          Math.min(anchor.right - width, window.innerWidth - width - 8),
        ),
        top:
          below + height <= window.innerHeight - 8
            ? below
            : Math.max(8, anchor.top - height - 4),
      })
    }
    placeMenu()
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    window.addEventListener('resize', placeMenu)
    window.addEventListener('scroll', placeMenu, true)
    return () => {
      window.removeEventListener('resize', placeMenu)
      window.removeEventListener('scroll', placeMenu, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (!(event.target instanceof Node)) return
      if (
        !trigger.current?.contains(event.target) &&
        !menu.current?.contains(event.target)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="scanner-action-icon scanner-more-button"
        aria-label={`Actions for ${user.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <EllipsisVerticalIcon aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div
            ref={menu}
            className="scanner-row-menu"
            role="menu"
            aria-label={`Actions for ${user.name}`}
            style={position}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                close()
              } else if (event.key === 'Tab') {
                close(false)
              } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                const items = Array.from(
                  menu.current?.querySelectorAll<HTMLElement>(
                    '[role="menuitem"]',
                  ) ?? [],
                )
                const index = items.indexOf(
                  document.activeElement as HTMLElement,
                )
                const direction = event.key === 'ArrowDown' ? 1 : -1
                items[
                  (index + direction + items.length) % items.length
                ]?.focus()
              }
            }}
          >
            <button
              role="menuitem"
              onClick={() => {
                close()
                onView()
              }}
            >
              <EyeIcon /> View details
            </button>
            <Can I="users.manage_sessions">
              <button
                role="menuitem"
                onClick={() => {
                  close()
                  onManageSessions()
                }}
              >
                <ClockIcon /> Manage sessions
              </button>
            </Can>
            {showDeleted && (
              <Can I="users.hard_delete">
                <button
                  role="menuitem"
                  className="danger"
                  onClick={() => {
                    close()
                    onHardDelete()
                  }}
                >
                  <TrashIcon /> Permanently delete
                </button>
              </Can>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}
