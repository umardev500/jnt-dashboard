import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { userCreateSchema } from '../lib/user-create'
import type { UserCreateInput } from '../lib/user-create'
import { userUpdateSchema } from '../lib/user-update'
import type { UserUpdateInput } from '../lib/user-update'
import { userQuerySchema } from '../lib/user-query'
import type { UserQuery } from '../lib/user-query'
import type { UserResponse } from '../types/user'
import { getAuthToken } from './auth'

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
    if (data.deleted) url.searchParams.set('deleted', 'true')

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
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

export const deleteUser = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const response = await fetch(new URL(`/api/users/${data.id}`, baseUrl), {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
    })
    if (!response.ok) throw new Error('Failed to delete user')
    return { id: data.id }
  })

export const restoreUser = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const response = await fetch(
      new URL(`/api/users/${data.id}/restore`, baseUrl),
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${await getAuthToken()}`,
        },
      },
    )
    if (!response.ok) throw new Error('Failed to restore user')
    return { id: data.id }
  })

export const hardDeleteUser = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const response = await fetch(
      new URL(`/api/users/${data.id}/hard`, baseUrl),
      {
        method: 'DELETE',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${await getAuthToken()}`,
        },
      },
    )
    if (!response.ok) throw new Error('Failed to permanently delete user')
    return { id: data.id }
  })

export const updateUser = createServerFn({ method: 'POST' })
  .validator((input: UserUpdateInput & { id: number }) =>
    userUpdateSchema
      .extend({ id: z.number().int().positive() })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const { id, ...fields } = data
    const response = await fetch(new URL(`/api/users/${id}`, baseUrl), {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
      body: JSON.stringify(fields),
    })
    if (!response.ok) {
      const details = (await response.text()).slice(0, 500)
      throw new Error(
        `Failed to update user (${response.status} ${response.statusText})${details ? `: ${details}` : ''}`,
      )
    }
    return { id }
  })

export const createUser = createServerFn({ method: 'POST' })
  .validator((input: UserCreateInput) => userCreateSchema.parse(input))
  .handler(async ({ data }): Promise<UserCreateInput> => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')

    const response = await fetch(new URL('/api/users', baseUrl), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const details = (await response.text()).slice(0, 500)
      throw new Error(
        `Failed to create user (${response.status} ${response.statusText})${details ? `: ${details}` : ''}`,
      )
    }
    return data
  })
