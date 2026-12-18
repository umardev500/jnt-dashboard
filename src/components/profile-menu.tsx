import { Link } from '@tanstack/react-router'
import {
  ClockIcon,
  ArrowRightOnRectangleIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useRef, useState } from 'react'
import profilePicture from '../../pp.jpeg'

export function ProfileMenu({ onLogout }: { onLogout?: () => void }) {
  const [open, setOpen] = useState(false)
  const [logoutNotice, setLogoutNotice] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !container.current?.contains(event.target)
      )
        setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div
      className="profile-menu"
      ref={container}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={trigger}
        className="profile-trigger"
        aria-label="Account menu"
        aria-expanded={open}
        aria-controls="account-dropdown"
        onClick={() => {
          setOpen(!open)
          setLogoutNotice(false)
        }}
      >
        <img src={profilePicture} alt="" />
      </button>
      {open && (
        <div className="profile-dropdown" id="account-dropdown">
          <div className="profile-dropdown-heading">
            <strong>Account</strong>
            <span>JNT workspace</span>
          </div>
          <Link to="/profile" onClick={() => setOpen(false)}>
            <UserCircleIcon />
            My profile
          </Link>
          <Link to="/activity" onClick={() => setOpen(false)}>
            <ClockIcon />
            Workspace activity
          </Link>
          <button
            className="logout-action"
            onClick={() => {
              if (onLogout) {
                setOpen(false)
                onLogout()
              } else {
                setLogoutNotice(true)
              }
            }}
          >
            <ArrowRightOnRectangleIcon />
            Log out
          </button>
          {logoutNotice && (
            <p className="logout-notice" role="status">
              Logout is not connected yet.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
