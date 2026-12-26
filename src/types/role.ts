/** A permission summary embedded in role responses. */
export interface Permission {
  id: number
  name: string
  description?: string
}

/** Role fields exposed by user and role list endpoints. */
export interface Role {
  id: number
  name: string
  description?: string
  permissions?: Permission[]
}

/** Cursor-paginated role options returned by the roles endpoint. */
export interface RoleResponse {
  items: Role[]
  meta: {
    per_page: number
    next_cursor?: string
    prev_cursor?: string
    has_more: boolean
  }
}
