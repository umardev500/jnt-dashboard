/** Credentials submitted to the sign-in endpoint. */
export interface LoginInput {
  username: string
  password: string
}

/** Token pair and expiry metadata returned by the authentication API. */
export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_at: string
}

/** Authenticated account, role, and permission data returned by `/api/auth/me`. */
export interface AuthProfile {
  user: {
    id: number
    name: string
    username: string
    email: string
    bio: string
    phone: string
    job_title: string
  }
  roles: Array<{ id: number; name: string }>
  permissions: string[]
}
