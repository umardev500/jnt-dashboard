import type { Role } from './role'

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

export interface UserResponse {
  items: DirectoryUser[]
  meta: {
    per_page: number
    next_cursor?: string
    prev_cursor?: string
    has_more: boolean
  }
}
