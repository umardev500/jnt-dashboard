/** User summary attached to the latest setting change. */
export interface SettingUserSummary {
  id: number
  name: string
  username: string
}

/** Setting keys supported by the current backend catalog. */
export type SettingKey =
  | 'auth.single_session_per_user'
  | 'scanners.checkout_photo_required'
  | 'scanners.return_photo_required'

/** A configurable boolean value in the settings catalog. */
export interface Setting {
  key: SettingKey
  label: string
  description: string
  type: string
  value: boolean
  updated_at?: string
  updated_by_id?: number
  updated_by?: SettingUserSummary
}

/** Settings grouped by their owning feature. */
export interface SettingGroup {
  category: string
  label: string
  description: string
  settings: Setting[]
}

/** Response from `GET /api/settings`. */
export interface SettingsList {
  items: SettingGroup[]
}
