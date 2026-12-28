import { Link, useNavigate } from '@tanstack/react-router'
import {
  ClockIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { logout } from '../server/auth'
import profilePicture from '../../pp.jpeg'
import { usePermission } from './permission-provider'
import { Can } from './permission-guards'
import { SettingsDrawer } from './settings-drawer'

export function ProfileMenu() {
  const navigate = useNavigate()
  const { reset } = usePermission()
  const [open, setOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [confirmingLogout, setConfirmingLogout] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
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
          <Can I="settings.manage">
            <button
              type="button"
              className="settings-menu-action"
              onClick={() => {
                setOpen(false)
                setSettingsOpen(true)
              }}
            >
              <Cog6ToothIcon />
              Settings
            </button>
          </Can>
          <button
            className="logout-action"
            onClick={() => {
              setConfirmingLogout((current) => !current)
            }}
            aria-expanded={confirmingLogout}
            aria-controls="logout-confirmation"
          >
            <ArrowRightOnRectangleIcon />
            Log out
          </button>
          {confirmingLogout && (
            <div
              className="profile-logout-confirmation"
              id="logout-confirmation"
              role="region"
              aria-label="Confirm logout"
            >
              <p>Are you sure you want to log out?</p>
              <div>
                <button
                  type="button"
                  className="profile-logout-cancel"
                  disabled={loggingOut}
                  onClick={() => setConfirmingLogout(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="profile-logout-confirm"
                  disabled={loggingOut}
                  onClick={async () => {
                    setLoggingOut(true)
                    try {
                      await logout()
                      reset()
                      setOpen(false)
                      toast.success('Signed out successfully')
                      await navigate({ to: '/login' })
                    } catch (error) {
                      toast.error(
                        error instanceof Error
                          ? error.message
                          : 'Could not sign out',
                      )
                    } finally {
                      setLoggingOut(false)
                    }
                  }}
                >
                  {loggingOut && (
                    <span
                      className="profile-logout-spinner"
                      aria-hidden="true"
                    />
                  )}
                  {loggingOut ? 'Signing out…' : 'Yes, log out'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {settingsOpen && (
        <SettingsDrawer onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  )
}
