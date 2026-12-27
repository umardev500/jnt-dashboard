import type { Role } from './role'
import type { CursorMeta } from './pagination'

/** User profile fields displayed in the management directory. */
export interface DirectoryUser {
  id: number
  name: string
  username: string
  email: string
  age: number | null
  avatar_url?: string | null
  bio: string
  phone: string
  job_title: string
  roles: Role[]
}

/** Cursor page returned by the user directory endpoint. */
export interface UserResponse {
  items: DirectoryUser[]
  meta: CursorMeta
}
