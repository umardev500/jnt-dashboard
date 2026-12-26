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
