export interface Permission {
  id: number
  name: string
  description?: string
}

export interface Feature {
  id: number
  name: string
  description?: string
  enabled: boolean
  permissions?: Permission[]
}

export interface Role {
  id: number
  name: string
  description?: string
  permissions: Permission[]
}

export interface CursorMeta {
  per_page: number
  next_cursor?: string
  prev_cursor?: string
  has_more: boolean
}

export interface CursorResponse<T> {
  items: T[]
  meta: CursorMeta
}

export interface RbacData {
  roles: Role[]
  features: Feature[]
}
