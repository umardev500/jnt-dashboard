import { createServerFn, createServerOnlyFn } from '@tanstack/react-start'
import type { Role, RoleResponse } from '../types/role'
import { getAuthToken } from './auth'

const ROLE_CACHE_TTL_MS = 5 * 60 * 1000
let cachedRoles: { items: Role[]; expiresAt: number } | undefined
let rolesRequest: Promise<Role[]> | undefined

async function fetchAllRoles(): Promise<Role[]> {
  const baseUrl = process.env.BASE_URL
  if (!baseUrl) throw new Error('BASE_URL is not configured')

  const roles: Role[] = []
  const seenCursors = new Set<string>()
  let cursor: string | undefined

  // Follow the endpoint's cursor metadata so the selector can offer every role.
  for (let page = 0; page < 100; page++) {
    const url = new URL('/api/rbac/roles', baseUrl)
    url.searchParams.set('limit', '100')
    url.searchParams.set('include_permissions', 'false')
    if (cursor) url.searchParams.set('cursor', cursor)

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
    })
    if (!response.ok) {
      const details = (await response.text()).slice(0, 500)
      throw new Error(
        `Failed to fetch roles (${response.status} ${response.statusText})${details ? `: ${details}` : ''}`,
      )
    }

    const result = (await response.json()) as RoleResponse
    roles.push(...result.items)
    const nextCursor = result.meta.next_cursor
    if (!result.meta.has_more || !nextCursor) return roles
    if (seenCursors.has(nextCursor))
      throw new Error('Role pagination returned a repeated cursor')
    seenCursors.add(nextCursor)
    cursor = nextCursor
  }

  throw new Error('Role pagination exceeded the maximum number of pages')
}

export const getRoles = createServerFn({ method: 'GET' }).handler(async () => {
  if (cachedRoles && cachedRoles.expiresAt > Date.now())
    return cachedRoles.items
  if (rolesRequest) return rolesRequest

  rolesRequest = fetchAllRoles()
  try {
    const items = await rolesRequest
    cachedRoles = { items, expiresAt: Date.now() + ROLE_CACHE_TTL_MS }
    return items
  } finally {
    rolesRequest = undefined
  }
})

export const invalidateRoleOptionsCache = createServerOnlyFn(() => {
  cachedRoles = undefined
  rolesRequest = undefined
})
