/** Permission metadata used by role and feature management. */
export interface Permission {
  id: number
  name: string
  description?: string
}

/** A permission namespace and its current availability. */
export interface Feature {
  id: number
  name: string
  description?: string
  enabled: boolean
  permissions?: Permission[]
}

/** A named group of permissions assigned to users. */
export interface Role {
  id: number
  name: string
  description?: string
  permissions: Permission[]
}

/** Cursor metadata returned by list endpoints. */
export interface CursorMeta {
  per_page: number
  next_cursor?: string
  prev_cursor?: string
  has_more: boolean
}

/** Generic cursor-paginated response shape used by RBAC endpoints. */
export interface CursorResponse<T> {
  items: T[]
  meta: CursorMeta
}

/** Initial data needed to render the RBAC management page. */
export interface RbacData {
  roles: Role[]
  features: Feature[]
}
