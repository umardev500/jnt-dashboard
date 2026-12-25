import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ChevronDownIcon,
  InformationCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import type { DirectoryUser } from '../types/user'
import type { Role } from '../types/role'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

export function UserEditDialog({
  user,
  roles,
  onClose,
}: {
  user: DirectoryUser
  roles: Role[]
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const roleControl = useRef<HTMLDivElement>(null)
  const roleInput = useRef<HTMLInputElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [selectedRoles, setSelectedRoles] = useState(() =>
    user.roles.map((role) => role.id),
  )
  const [roleQuery, setRoleQuery] = useState('')
  const [roleMenuOpen, setRoleMenuOpen] = useState(false)
  const [activeRoleIndex, setActiveRoleIndex] = useState(0)
  const [menuPosition, setMenuPosition] = useState<{
    left: number
    width: number
    maxHeight: number
    top?: number
    bottom?: number
  } | null>(null)
  const availableRoles = [
    ...user.roles,
    ...roles.filter((role) => !user.roles.some((current) => current.id === role.id)),
  ]
  const matchingRoles = availableRoles.filter((role) =>
    role.name.toLowerCase().includes(roleQuery.toLowerCase()),
  )

  function toggleRole(roleId: number) {
    setSelectedRoles((current) =>
      current.includes(roleId)
        ? current.filter((id) => id !== roleId)
        : [...current, roleId],
    )
    setRoleQuery('')
    setActiveRoleIndex(0)
  }
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useLayoutEffect(() => {
    if (!roleMenuOpen || !roleControl.current) return
    const control = roleControl.current
    function positionMenu() {
      const rect = control.getBoundingClientRect()
      const gap = 4
      const margin = 8
      const below = window.innerHeight - rect.bottom - gap - margin
      const above = rect.top - gap - margin
      const desiredHeight = Math.min(180, Math.max(1, matchingRoles.length) * 38 + 2)
      const flip = below < desiredHeight && above > below
      setMenuPosition({
        left: rect.left,
        width: rect.width,
        maxHeight: Math.max(0, Math.min(180, flip ? above : below)),
        ...(flip
          ? { bottom: window.innerHeight - rect.top + gap }
          : { top: rect.bottom + gap }),
      })
    }
    positionMenu()
    const observer = new ResizeObserver(positionMenu)
    observer.observe(control)
    window.addEventListener('resize', positionMenu)
    window.addEventListener('scroll', positionMenu, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', positionMenu)
      window.removeEventListener('scroll', positionMenu, true)
    }
  }, [roleMenuOpen, matchingRoles.length])

  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      className="scanner-dialog scanner-edit-dialog user-edit-preview"
      onClose={onClose}
      aria-labelledby="user-edit-title"
    >
      <div className="scanner-dialog-header">
        <div>
          <h2 id="user-edit-title">Edit user</h2>
          <p className="scanner-edit-note">
            Update profile details for @{user.username}.
          </p>
        </div>
        <button
          aria-label="Close edit user dialog"
          onClick={() => dialog.current?.close()}
        >
          <XMarkIcon />
        </button>
      </div>
      <form
        className="scanner-edit-form"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="scanner-edit-grid user-edit-grid">
          <label>
            Name
            <input defaultValue={user.name} />
          </label>
          <label>
            Username
            <input defaultValue={user.username} />
          </label>
          <label>
            Email
            <input type="email" defaultValue={user.email} />
          </label>
          <label>
            Phone
            <input defaultValue={user.phone} />
          </label>
          <label>
            Job title
            <input defaultValue={user.job_title} />
          </label>
          <label>
            Age
            <input type="number" min={1} defaultValue={user.age ?? ''} />
          </label>
          <label>
            Bio
            <textarea rows={3} defaultValue={user.bio} />
          </label>
          <div
            className="user-edit-roles user-form-role-field"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setRoleMenuOpen(false)
            }}
          >
            <label htmlFor="edit-user-role-input">Roles</label>
            <div
              ref={roleControl}
              className="user-role-control"
              onClick={() => roleInput.current?.focus()}
            >
              {availableRoles
                .filter((role) => selectedRoles.includes(role.id))
                .map((role) => (
                  <span className="user-role-chip" key={role.id}>
                    {role.name}
                    <button
                      type="button"
                      aria-label={`Remove ${role.name}`}
                      onClick={() => toggleRole(role.id)}
                    >
                      <XMarkIcon />
                    </button>
                  </span>
                ))}
              <input
                id="edit-user-role-input"
                ref={roleInput}
                role="combobox"
                aria-label="Add a role"
                aria-expanded={roleMenuOpen}
                aria-controls="edit-user-role-options"
                aria-autocomplete="list"
                aria-activedescendant={
                  roleMenuOpen && matchingRoles[activeRoleIndex]
                    ? `edit-user-role-option-${matchingRoles[activeRoleIndex].id}`
                    : undefined
                }
                placeholder={selectedRoles.length ? '' : 'Search and add roles'}
                value={roleQuery}
                disabled={!availableRoles.length}
                onFocus={() => setRoleMenuOpen(true)}
                onClick={() => setRoleMenuOpen(true)}
                onChange={(event) => {
                  setRoleQuery(event.target.value)
                  setActiveRoleIndex(0)
                  setRoleMenuOpen(true)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault()
                    setRoleMenuOpen(true)
                    setActiveRoleIndex((index) =>
                      Math.max(
                        0,
                        Math.min(
                          matchingRoles.length - 1,
                          index + (event.key === 'ArrowDown' ? 1 : -1),
                        ),
                      ),
                    )
                  } else if (event.key === 'Enter' && roleMenuOpen) {
                    event.preventDefault()
                    if (matchingRoles[activeRoleIndex])
                      toggleRole(matchingRoles[activeRoleIndex].id)
                  } else if (event.key === 'Escape' && roleMenuOpen) {
                    event.preventDefault()
                    event.stopPropagation()
                    setRoleMenuOpen(false)
                  } else if (
                    event.key === 'Backspace' &&
                    !roleQuery &&
                    selectedRoles.length
                  ) {
                    toggleRole(selectedRoles[selectedRoles.length - 1])
                  }
                }}
              />
              <ChevronDownIcon className="user-role-chevron" aria-hidden="true" />
            </div>
            {roleMenuOpen && menuPosition && (
              <div
                id="edit-user-role-options"
                className="user-role-options"
                role="listbox"
                aria-label="Available roles"
                aria-multiselectable="true"
                style={menuPosition}
              >
                {matchingRoles.length ? (
                  matchingRoles.map((role, index) => (
                    <div
                      key={role.id}
                      id={`edit-user-role-option-${role.id}`}
                      role="option"
                      aria-selected={selectedRoles.includes(role.id)}
                      className={index === activeRoleIndex ? 'is-active' : undefined}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => toggleRole(role.id)}
                    >
                      {role.name}
                      {selectedRoles.includes(role.id) ? ' ✓' : ''}
                    </div>
                  ))
                ) : (
                  <div>No roles found</div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="user-edit-notice" role="note">
          <InformationCircleIcon aria-hidden="true" />
          <span>Editing is a preview. Changes can’t be saved yet.</span>
        </div>
        <div className="scanner-edit-actions">
          <button
            type="button"
            className="details-button"
            onClick={() => dialog.current?.close()}
          >
            Close
          </button>
          <button
            type="submit"
            className="scanner-save-button"
            disabled
            title="User update API is not connected yet"
          >
            Save changes
          </button>
        </div>
      </form>
    </dialog>
  )
}
