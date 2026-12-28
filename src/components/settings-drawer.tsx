import {
  ArrowPathIcon,
  Cog6ToothIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import type { SettingGroup, SettingsList } from '../types/settings'
import { getSettings, updateSetting } from '../server/settings'
import { ToggleSwitch } from './toggle-switch'
import { useDialogBackdropDismiss } from './use-dialog-backdrop-dismiss'

const categoryIcons = {
  auth: ShieldCheckIcon,
  scanners: QrCodeIcon,
} as const

export function SettingsDrawer({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [groups, setGroups] = useState<SettingGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const backdropDismiss = useDialogBackdropDismiss(requestClose)

  function requestClose() {
    if (closing) return

    document.documentElement.classList.remove('settings-drawer-open')
    setClosing(true)
  }

  useEffect(() => {
    const appRoot = document.documentElement
    appRoot.classList.add('settings-drawer-open')
    dialog.current?.showModal()
    void loadSettings()

    return () => {
      appRoot.classList.remove('settings-drawer-open')
    }
  }, [])

  async function loadSettings() {
    setLoading(true)
    setLoadError('')

    try {
      const result: SettingsList = await getSettings()
      setGroups(result.items)
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Could not load settings.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function toggleSetting(key: string, nextValue: boolean) {
    if (savingKey) return

    const startedAt = performance.now()
    setSavingKey(key)

    try {
      await updateSetting({ data: { key, value: nextValue } })
      setGroups((current) =>
        current.map((group) => ({
          ...group,
          settings: group.settings.map((setting) =>
            setting.key === key ? { ...setting, value: nextValue } : setting,
          ),
        })),
      )
      toast.success('Setting updated')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not update setting.',
      )
    } finally {
      const remaining = Math.max(0, 250 - (performance.now() - startedAt))
      if (remaining) {
        await new Promise((resolve) => window.setTimeout(resolve, remaining))
      }

      setSavingKey(null)
    }
  }

  return (
    <dialog
      {...backdropDismiss}
      ref={dialog}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
      onAnimationEnd={(event) => {
        if (
          closing &&
          event.animationName === 'settings-drawer-exit' &&
          event.target === event.currentTarget
        ) {
          dialog.current?.close()
        }
      }}
      className={closing ? 'settings-drawer is-closing' : 'settings-drawer'}
      aria-labelledby="settings-drawer-title"
    >
      <header className="settings-drawer-header">
        <div className="settings-drawer-title">
          <span className="settings-drawer-mark" aria-hidden="true">
            <Cog6ToothIcon />
          </span>
          <div>
            <span className="settings-drawer-eyebrow">Workspace</span>
            <h2 id="settings-drawer-title">Settings</h2>
            <p>Control sign-in and scanner workflows.</p>
          </div>
        </div>
        <button
          type="button"
          className="settings-drawer-close"
          aria-label="Close settings"
          disabled={savingKey !== null}
          onClick={requestClose}
        >
          <XMarkIcon />
        </button>
      </header>

      <div className="settings-drawer-body">
        {loading ? (
          <div className="settings-drawer-loading" role="status">
            <span className="settings-loading-spinner" aria-hidden="true" />
            <span>Loading settings</span>
          </div>
        ) : loadError ? (
          <div className="settings-drawer-error" role="alert">
            <p>{loadError}</p>
            <button type="button" onClick={() => void loadSettings()}>
              <ArrowPathIcon aria-hidden="true" /> Try again
            </button>
          </div>
        ) : groups.length === 0 ? (
          <div className="settings-drawer-empty" role="status">
            <Cog6ToothIcon aria-hidden="true" />
            <strong>No settings available</strong>
            <span>The settings catalog did not return any options.</span>
          </div>
        ) : (
          groups.map((group) => {
            const CategoryIcon =
              group.category === 'auth'
                ? categoryIcons.auth
                : group.category === 'scanners'
                  ? categoryIcons.scanners
                  : Cog6ToothIcon

            return (
              <section
                className="settings-category"
                key={group.category}
                aria-labelledby={`settings-category-${group.category}`}
              >
                <div className="settings-category-heading">
                  <span className="settings-category-icon" aria-hidden="true">
                    <CategoryIcon />
                  </span>
                  <div>
                    <h3 id={`settings-category-${group.category}`}>
                      {group.label}
                    </h3>
                    <p>{group.description}</p>
                  </div>
                </div>
                <div className="settings-list">
                  {group.settings.map((setting) => {
                    const saving = savingKey === setting.key

                    return (
                      <article className="settings-item" key={setting.key}>
                        <div className="settings-item-copy">
                          <h4>{setting.label}</h4>
                          <p>{setting.description}</p>
                        </div>
                        <ToggleSwitch
                          checked={setting.value}
                          label={setting.label}
                          disabled={savingKey !== null}
                          loading={saving}
                          onCheckedChange={(nextValue) =>
                            void toggleSetting(setting.key, nextValue)
                          }
                        />
                      </article>
                    )
                  })}
                </div>
              </section>
            )
          })
        )}
      </div>

      <footer className="settings-drawer-footer">
        <span>Changes apply to workspace behavior.</span>
        <button
          type="button"
          className="details-button"
          disabled={savingKey !== null}
          onClick={requestClose}
        >
          Done
        </button>
      </footer>
    </dialog>
  )
}
