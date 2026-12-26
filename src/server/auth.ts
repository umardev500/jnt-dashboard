import { createServerFn, createServerOnlyFn } from '@tanstack/react-start'
import { getCookie, setCookie } from '@tanstack/react-start/server'
import { z } from 'zod'
import type { LoginInput, TokenResponse } from '../types/auth'

const loginInputSchema = z.object({
  username: z.string().trim().min(1).max(50),
  password: z.string().min(1),
})

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string().min(1),
  expires_at: z.string().datetime({ offset: true }),
})

export const login = createServerFn({ method: 'POST' })
  .validator((input: LoginInput) => loginInputSchema.parse(input))
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')

    const response = await fetch(new URL('/api/auth/login', baseUrl), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      if (response.status === 401 || response.status === 403)
        throw new Error('Username or password is incorrect.')
      const details = (await response.text()).slice(0, 300)
      throw new Error(
        `Sign in failed (${response.status})${details ? `: ${details}` : ''}`,
      )
    }

    const token: TokenResponse = tokenResponseSchema.parse(await response.json())
    const expiresAt = new Date(token.expires_at)
    const maxAge = Math.floor((expiresAt.getTime() - Date.now()) / 1000)
    if (maxAge <= 0) throw new Error('The server returned an expired login token.')

    setCookie('jnt_access_token', token.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge,
      expires: expiresAt,
    })

    return { token_type: token.token_type, expires_at: token.expires_at }
  })

export const hasLoginSession = createServerFn({ method: 'GET' }).handler(() =>
  Boolean(getCookie('jnt_access_token')),
)

export const logout = createServerFn({ method: 'POST' }).handler(() => {
  setCookie('jnt_access_token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  })
  return { success: true }
})

export const getAuthToken = createServerOnlyFn(() => {
  const token = getCookie('jnt_access_token')
  if (!token) throw new Error('Not authenticated. Please sign in again.')
  return token
})
