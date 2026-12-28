import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { DEFAULT_SESSION_LIMIT, sessionQuerySchema } from '../lib/session-query'
import type { SessionQuery } from '../lib/session-query'
import type { LoginSessionResponse } from '../types/session'
import { getAuthToken } from './auth'
import { buildHttpError, getApiBaseUrl } from './http'

const forceLogoutSchema = z.object({
  userId: z.number().int().positive(),
  sessionId: z.string().trim().min(1).max(512),
})

/** Builds a cursor page URL for all sessions or one user's session history. */
function buildSessionsUrl(baseUrl: string, query: SessionQuery): URL {
  const url = new URL('/api/auth/sessions', baseUrl)
  const params = url.searchParams

  params.set('limit', String(query.limit ?? DEFAULT_SESSION_LIMIT))

  if (query.cursor) {
    params.set('cursor', query.cursor)
  }

  if (query.user_id !== undefined) {
    params.set('user_id', String(query.user_id))
  }

  if (query.active !== undefined) {
    params.set('active', String(query.active))
  }

  if (query.q) {
    params.set('q', query.q)
  }

  return url
}

/** Lists login sessions using the API's cursor and optional user filter. */
export const getLoginSessions = createServerFn({ method: 'GET' })
  .validator((input: SessionQuery) => sessionQuerySchema.parse(input))
  .handler(async ({ data }): Promise<LoginSessionResponse> => {
    const endpoint = buildSessionsUrl(getApiBaseUrl(), data)
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to fetch login sessions', response)
    }

    return (await response.json()) as LoginSessionResponse
  })

/** Revokes one login session owned by the specified user. */
export const forceLogoutSession = createServerFn({ method: 'POST' })
  .validator((input: unknown) => forceLogoutSchema.parse(input))
  .handler(async ({ data }) => {
    const endpoint = new URL(
      `/api/auth/users/${data.userId}/sessions/${encodeURIComponent(data.sessionId)}`,
      getApiBaseUrl(),
    )
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to force logout session', response)
    }

    return { userId: data.userId, sessionId: data.sessionId }
  })
