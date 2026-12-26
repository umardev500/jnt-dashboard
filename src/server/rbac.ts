import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { CursorResponse, Feature, RbacData, Role } from '../types/rbac'
import { getAuthToken } from './auth'
import { invalidateRoleOptionsCache } from './roles'

async function fetchAllPages<T>(
  endpoint: '/api/rbac/roles' | '/api/rbac/features',
  params: Record<string, string>,
): Promise<T[]> {
  const baseUrl = process.env.BASE_URL
  if (!baseUrl) throw new Error('BASE_URL is not configured')
  const items: T[] = []
  const seenCursors = new Set<string>()
  let cursor: string | undefined

  for (let page = 0; page < 100; page++) {
    const url = new URL(endpoint, baseUrl)
    url.searchParams.set('limit', '100')
    for (const [key, value] of Object.entries(params))
      url.searchParams.set(key, value)
    if (cursor) url.searchParams.set('cursor', cursor)

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
    })
    if (!response.ok) {
      const details = (await response.text()).slice(0, 400)
      throw new Error(
        `Failed to fetch RBAC data (${response.status} ${response.statusText})${details ? `: ${details}` : ''}`,
      )
    }

    const result = (await response.json()) as CursorResponse<T>
    items.push(...result.items)
    if (!result.meta.has_more || !result.meta.next_cursor) return items
    if (seenCursors.has(result.meta.next_cursor))
      throw new Error('RBAC pagination returned a repeated cursor')
    seenCursors.add(result.meta.next_cursor)
    cursor = result.meta.next_cursor
  }
  throw new Error('RBAC pagination exceeded the maximum number of pages')
}

export const getRbacData = createServerFn({ method: 'GET' }).handler(
  async (): Promise<RbacData> => {
    const roles = await fetchAllPages<Role>('/api/rbac/roles', {
      include_permissions: 'true',
    })
    const features = await fetchAllPages<Feature>('/api/rbac/features', {})
    return { roles, features }
  },
)

export const setRbacFeatureEnabled = createServerFn({ method: 'POST' })
  .validator(
    z.object({ id: z.number().int().positive(), enabled: z.boolean() }),
  )
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const response = await fetch(
      new URL(`/api/rbac/features/${data.id}`, baseUrl),
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await getAuthToken()}`,
        },
        body: JSON.stringify({ enabled: data.enabled }),
      },
    )
    if (!response.ok) throw new Error('Failed to update feature')
    return data
  })

const roleFieldsSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim(),
})

export const createRbacRole = createServerFn({ method: 'POST' })
  .validator(roleFieldsSchema)
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const response = await fetch(new URL('/api/rbac/roles', baseUrl), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
      body: JSON.stringify(data),
    })
    if (!response.ok) throw new Error('Failed to create role')
    invalidateRoleOptionsCache()
    return (await response.json()) as Role
  })

export const updateRbacRole = createServerFn({ method: 'POST' })
  .validator(
    roleFieldsSchema.extend({ id: z.number().int().positive() }),
  )
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const { id, ...fields } = data
    const response = await fetch(new URL(`/api/rbac/roles/${id}`, baseUrl), {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
      body: JSON.stringify(fields),
    })
    if (!response.ok) throw new Error('Failed to update role')
    invalidateRoleOptionsCache()
    return data
  })

export const setRbacRolePermissions = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.number().int().positive(),
      permission_ids: z.array(z.number().int().positive()),
    }),
  )
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const response = await fetch(
      new URL(`/api/rbac/roles/${data.id}/permissions`, baseUrl),
      {
        method: 'PUT',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await getAuthToken()}`,
        },
        body: JSON.stringify({ permission_ids: data.permission_ids }),
      },
    )
    if (!response.ok) throw new Error('Failed to update role permissions')
    return data
  })

export const deleteRbacRole = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const response = await fetch(new URL(`/api/rbac/roles/${data.id}`, baseUrl), {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
    })
    if (!response.ok) throw new Error('Failed to delete role')
    invalidateRoleOptionsCache()
    return { id: data.id }
  })
