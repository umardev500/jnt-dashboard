import { createServerFn, createServerOnlyFn } from '@tanstack/react-start'
import type { Role, RoleResponse } from '../types/role'
import { getAuthToken } from './auth'
import { buildHttpError, getApiBaseUrl } from './http'
import {
  DEFAULT_CURSOR_PAGE_LIMIT,
  fetchAllCursorPages,
} from './cursor-pagination'

const ROLE_CACHE_TTL_MS = 5 * 60 * 1000
let cachedRoles: { items: Role[]; expiresAt: number } | undefined
let rolesRequest: Promise<Role[]> | undefined

/** Builds one lightweight role-options page request URL. */
function buildRolePageUrl(baseUrl: string, cursor?: string): URL {
  const url = new URL('/api/rbac/roles', baseUrl)
  const params = url.searchParams

  params.set('limit', DEFAULT_CURSOR_PAGE_LIMIT)
  params.set('include_permissions', 'false')

  if (cursor) {
    params.set('cursor', cursor)
  }

  return url
}

/** Fetches one role-options page. */
async function fetchRolePage(url: URL): Promise<RoleResponse> {
  const token = await getAuthToken()

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    throw await buildHttpError('Failed to fetch roles', response)
  }

  return (await response.json()) as RoleResponse
}

/** Follows cursor metadata so role selectors can offer every available role. */
async function fetchAllRoles(): Promise<Role[]> {
  const baseUrl = getApiBaseUrl()

  return fetchAllCursorPages(
    (cursor) => fetchRolePage(buildRolePageUrl(baseUrl, cursor)),
    'Role',
  )
}

/** Returns role options, reusing the short-lived server cache when available. */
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

/** Clears role options after a role mutation so later reads see fresh data. */
export const invalidateRoleOptionsCache = createServerOnlyFn(() => {
  cachedRoles = undefined
  rolesRequest = undefined
})
