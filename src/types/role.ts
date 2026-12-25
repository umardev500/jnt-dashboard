export interface Permission {
  id: number
  name: string
  description?: string
}

export interface Role {
  id: number
  name: string
  description?: string
  permissions?: Permission[]
}

export interface RoleResponse {
  items: Role[]
  meta: {
    per_page: number
    next_cursor?: string
    prev_cursor?: string
    has_more: boolean
  }
}
