export interface DirectoryUser {
  id: number
  name: string
  username: string
  email: string
  age: number | null
  bio: string
  phone: string
  job_title: string
  roles: { id: number; name: string; description: string }[]
}

export interface UserResponse {
  items: DirectoryUser[]
  pagination: { limit: number; has_more: boolean }
}
