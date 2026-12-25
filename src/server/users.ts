import { createServerFn } from '@tanstack/react-start'
import { userQuerySchema } from '../lib/user-query'
import type { UserQuery } from '../lib/user-query'
import type { UserResponse } from '../types/user'

export const getUsers = createServerFn({ method: 'GET' })
  .validator((input: UserQuery | undefined) =>
    userQuerySchema.parse(input ?? {}),
  )
  .handler(async ({ data }): Promise<UserResponse> => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')

    const url = new URL('/api/users', baseUrl)
    url.searchParams.set('limit', String(data.limit ?? 10))
    if (data.cursor) url.searchParams.set('cursor', data.cursor)
    if (data.q) url.searchParams.set('q', data.q)
    if (data.role_id !== undefined)
      url.searchParams.set('role_id', String(data.role_id))

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${process.env.API_TOKEN}`,
      },
    })
    if (!response.ok) {
      const details = (await response.text()).slice(0, 500)
      throw new Error(
        `Failed to fetch users (${response.status} ${response.statusText})${details ? `: ${details}` : ''}`,
      )
    }
    return (await response.json()) as UserResponse
  })
