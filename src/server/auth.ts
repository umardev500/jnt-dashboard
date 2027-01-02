import { createServerFn, createServerOnlyFn } from '@tanstack/react-start'
import {
  getCookie,
  getRequestHeader,
  setCookie,
} from '@tanstack/react-start/server'
import { z } from 'zod'
import type { AuthProfile, LoginInput, TokenResponse } from '../types/auth'
import { buildHttpError, getApiBaseUrl } from './http'

const loginInputSchema = z.object({
  username: z.string().trim().min(1).max(50),
  password: z.string().min(1),
})

const activationInputSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(1),
})

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  token_type: z.string().min(1),
  expires_at: z.string().datetime({ offset: true }),
})

const ACCESS_TOKEN_REFRESH_MARGIN_MS = 30_000
const LOGIN_ERROR_DETAIL_LIMIT = 300

function setTokenCookies(token: TokenResponse, maxAge: number) {
  const sharedOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  }
  const expiresAt = new Date(token.expires_at)
  setCookie('jnt_access_token', token.access_token, {
    ...sharedOptions,
    maxAge,
    expires: expiresAt,
  })
  // Keep the refresh token in a session cookie; the API owns its validity.
  setCookie('jnt_refresh_token', token.refresh_token, sharedOptions)
  setCookie('jnt_access_expires_at', token.expires_at, {
    ...sharedOptions,
    maxAge,
    expires: expiresAt,
  })
}

function clearTokenCookies() {
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  }
  setCookie('jnt_access_token', '', options)
  setCookie('jnt_refresh_token', '', options)
  setCookie('jnt_access_expires_at', '', options)
}

/** Authenticates the user and stores the returned tokens in secure cookies. */
export const login = createServerFn({ method: 'POST' })
  .validator((input: LoginInput) => loginInputSchema.parse(input))
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const headers = new Headers({
      Accept: 'application/json',
      'Content-Type': 'application/json',
    })
    const userAgent = getRequestHeader('user-agent')
    const forwardedFor = getRequestHeader('x-forwarded-for')
    const realIp = getRequestHeader('x-real-ip')

    if (userAgent) headers.set('User-Agent', userAgent)

    // Forward proxy-provided client IP headers; the API must trust only known proxies.
    if (forwardedFor) headers.set('X-Forwarded-For', forwardedFor)
    if (realIp) headers.set('X-Real-IP', realIp)

    const response = await fetch(new URL('/api/auth/login', baseUrl), {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      if (response.status === 401 || response.status === 403)
        throw new Error('Username or password is incorrect.')
      const details = (await response.text()).slice(0, LOGIN_ERROR_DETAIL_LIMIT)
      throw new Error(
        `Sign in failed (${response.status})${details ? `: ${details}` : ''}`,
      )
    }

    const token: TokenResponse = tokenResponseSchema.parse(
      await response.json(),
    )
    const maxAge = Math.floor(
      (new Date(token.expires_at).getTime() - Date.now()) / 1000,
    )
    if (maxAge <= 0)
      throw new Error('The server returned an expired login token.')

    setTokenCookies(token, maxAge)

    return { token_type: token.token_type, expires_at: token.expires_at }
  })

/** Activates an account using the one-time token from the public link. */
export const activateAccount = createServerFn({ method: 'POST' })
  .validator((input: z.infer<typeof activationInputSchema>) =>
    activationInputSchema.parse(input),
  )
  .handler(async ({ data }) => {
    const response = await fetch(
      new URL('/api/auth/activate', getApiBaseUrl()),
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(data),
      },
    )

    if (!response.ok) {
      throw new Error(
        response.status === 400 ||
          response.status === 401 ||
          response.status === 410
          ? 'This link is invalid or expired, or the password was rejected.'
          : 'Could not activate your account. Please try again.',
      )
    }

    return { success: true }
  })

/** Checks whether the request has a valid access or refresh session. */
export const hasLoginSession = createServerFn({ method: 'GET' }).handler(
  async () => {
    try {
      await getAuthToken()
      return true
    } catch {
      return false
    }
  },
)

/** Loads the signed-in user's profile and effective access from the API. */
export const getAuthProfile = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AuthProfile> => {
    const baseUrl = getApiBaseUrl()
    const token = await getAuthToken()
    const response = await fetch(new URL('/api/auth/me', baseUrl), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to fetch profile', response)
    }

    return (await response.json()) as AuthProfile
  },
)

/** Ends the API session and clears local authentication cookies. */
export const logout = createServerFn({ method: 'POST' }).handler(async () => {
  const baseUrl = getApiBaseUrl()
  const token = getCookie('jnt_access_token')
  const headers = new Headers({ Accept: 'application/json' })

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(new URL('/api/auth/logout', baseUrl), {
    method: 'POST',
    headers,
  })

  // A 401 means the API session is already invalid, so local sign-out can finish.
  if (!response.ok && response.status !== 401) {
    throw await buildHttpError('Failed to log out', response)
  }

  clearTokenCookies()
  return { success: true }
})

/** Returns a usable access token, refreshing it when required. */
export const getAuthToken = createServerOnlyFn(async () => {
  const token = getCookie('jnt_access_token')
  const refreshToken = getCookie('jnt_refresh_token')
  const expiresAt = getCookie('jnt_access_expires_at')
  const expiresSoon =
    !expiresAt ||
    new Date(expiresAt).getTime() <= Date.now() + ACCESS_TOKEN_REFRESH_MARGIN_MS

  if (token && !expiresSoon) return token
  if (!refreshToken) {
    clearTokenCookies()
    throw new Error('Your session expired. Please sign in again.')
  }

  const baseUrl = getApiBaseUrl()
  console.info('[auth] Refreshing access token')
  let response: Response
  try {
    response = await fetch(new URL('/api/auth/refresh', baseUrl), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
  } catch {
    console.error('[auth] Access token refresh request failed')
    clearTokenCookies()
    throw new Error('Your session expired. Please sign in again.')
  }
  if (!response.ok) {
    console.warn('[auth] Access token refresh failed', response.status)
    clearTokenCookies()
    throw new Error('Your session expired. Please sign in again.')
  }

  const refreshedToken: TokenResponse = tokenResponseSchema.parse(
    await response.json(),
  )
  const maxAge = Math.floor(
    (new Date(refreshedToken.expires_at).getTime() - Date.now()) / 1000,
  )
  if (maxAge <= 0) {
    clearTokenCookies()
    throw new Error('The server returned an expired access token.')
  }
  setTokenCookies(refreshedToken, maxAge)
  console.info('[auth] Access token refreshed successfully')
  return refreshedToken.access_token
})
