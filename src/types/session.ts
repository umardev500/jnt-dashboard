import type { CursorMeta } from './pagination'

/** Compact user details included with a login session. */
export interface SessionUserSummary {
  id: number
  name: string
  username: string
}

/** Login session and its current lifecycle state. */
export interface LoginSession {
  id: number
  session_id: string
  user_id: number
  user: SessionUserSummary
  ip_address?: string | null
  user_agent?: string | null
  logged_in_at: string
  expires_at: string
  logged_out_at?: string | null
  logged_out_by_id?: number | null
  logged_out_by?: SessionUserSummary | null
  logout_reason?: string
  active: boolean
}

/** Cursor page returned by the authentication session endpoints. */
export interface LoginSessionResponse {
  items: LoginSession[]
  meta: CursorMeta
}
