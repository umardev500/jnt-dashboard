import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { DEFAULT_USER_LIMIT, userQuerySchema } from '../lib/user-query'
import type { UserQuery } from '../lib/user-query'
import { userCreateSchema } from '../lib/user-create'
import type { UserCreateInput } from '../lib/user-create'
import { userUpdateSchema } from '../lib/user-update'
import type { UserUpdateInput } from '../lib/user-update'
import type { UserResponse } from '../types/user'
import type { UserImportResult } from '../types/user-import'
import { getAuthToken } from './auth'
import { buildHttpError, getApiBaseUrl } from './http'

const userIdSchema = z.object({ id: z.number().int().positive() })
const userUpdateRequestSchema = userUpdateSchema.extend({
  id: z.number().int().positive(),
})

/** Builds the user list URL from the validated query values. */
function buildUsersUrl(baseUrl: string, query: UserQuery): URL {
  const url = new URL('/api/users', baseUrl)
  const params = url.searchParams

  params.set('limit', String(query.limit ?? DEFAULT_USER_LIMIT))

  if (query.cursor) {
    params.set('cursor', query.cursor)
  }

  if (query.q) {
    params.set('q', query.q)
  }

  // Keep omission distinct from an explicitly supplied role filter.
  if (query.role_id !== undefined) {
    params.set('role_id', String(query.role_id))
  }

  if (query.deleted) {
    params.set('deleted', 'true')
  }

  return url
}

/** Lists users with the API's cursor, search, role, and deletion filters. */
export const getUsers = createServerFn({ method: 'GET' })
  .validator((input: UserQuery | undefined) =>
    userQuerySchema.parse(input ?? {}),
  )
  .handler(async ({ data }): Promise<UserResponse> => {
    const baseUrl = getApiBaseUrl()
    const endpoint = buildUsersUrl(baseUrl, data)
    const token = await getAuthToken()

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to fetch users', response)
    }

    return (await response.json()) as UserResponse
  })

/** Soft-deletes a user account. */
export const deleteUser = createServerFn({ method: 'POST' })
  .validator((input: unknown) => userIdSchema.parse(input))
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL(`/api/users/${data.id}`, baseUrl)
    const token = await getAuthToken()

    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to delete user')
    }

    return { id: data.id }
  })

/** Restores a soft-deleted user account. */
export const restoreUser = createServerFn({ method: 'POST' })
  .validator((input: unknown) => userIdSchema.parse(input))
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL(`/api/users/${data.id}/restore`, baseUrl)
    const token = await getAuthToken()

    const response = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to restore user')
    }

    return { id: data.id }
  })

/** Permanently deletes a user account. */
export const hardDeleteUser = createServerFn({ method: 'POST' })
  .validator((input: unknown) => userIdSchema.parse(input))
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL(`/api/users/${data.id}/hard`, baseUrl)
    const token = await getAuthToken()

    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to permanently delete user')
    }

    return { id: data.id }
  })

/** Applies profile field changes and role additions/removals for a user. */
export const updateUser = createServerFn({ method: 'POST' })
  .validator((input: UserUpdateInput & { id: number }) =>
    userUpdateRequestSchema.parse(input),
  )
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const { id, ...fields } = data
    const endpoint = new URL(`/api/users/${id}`, baseUrl)
    const token = await getAuthToken()

    const response = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(fields),
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to update user', response)
    }

    return { id }
  })

/**
 * Creates a user and returns the validated input for the existing caller contract.
 */
export const createUser = createServerFn({ method: 'POST' })
  .validator((input: UserCreateInput) => userCreateSchema.parse(input))
  .handler(async ({ data }): Promise<UserCreateInput> => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL('/api/users', baseUrl)
    const token = await getAuthToken()

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to create user', response)
    }

    return data
  })

/** Imports a CSV upload and returns created users plus any rejected rows. */
export const importUsersCsv = createServerFn({ method: 'POST' })
  .validator((input: FormData) => {
    if (!(input instanceof FormData)) {
      throw new Error('Choose a CSV file to import.')
    }

    const file = input.get('file')
    if (!file || typeof file === 'string') {
      throw new Error('Choose a CSV file to import.')
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      throw new Error('Choose a CSV file.')
    }

    const upload = new FormData()
    upload.append('file', file, file.name)
    return upload
  })
  .handler(async ({ data }): Promise<UserImportResult> => {
    const endpoint = new URL('/api/users/import', getApiBaseUrl())
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: data,
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to import users', response)
    }

    return (await response.json()) as UserImportResult
  })
