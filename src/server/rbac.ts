import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { CursorResponse, Feature, RbacData, Role } from '../types/rbac'
import { getAuthToken } from './auth'
import {
  DEFAULT_CURSOR_PAGE_LIMIT,
  fetchAllCursorPages,
} from './cursor-pagination'
import { buildHttpError, getApiBaseUrl } from './http'
import { invalidateRoleOptionsCache } from './roles'

const RBAC_ERROR_DETAIL_LIMIT = 400
type RbacEndpoint = '/api/rbac/roles' | '/api/rbac/features'

/**
 * Builds one RBAC page URL with shared query values and an optional cursor.
 *
 * @param baseUrl Base URL of the backend API.
 * @param endpoint Supported roles or features collection.
 * @param params Query parameters repeated on every page.
 * @param cursor Cursor returned by the previous page, when present.
 */
function buildRbacPageUrl(
  baseUrl: string,
  endpoint: RbacEndpoint,
  params: Record<string, string>,
  cursor?: string,
): URL {
  const url = new URL(endpoint, baseUrl)
  const searchParams = url.searchParams

  searchParams.set('limit', DEFAULT_CURSOR_PAGE_LIMIT)

  for (const [key, value] of Object.entries(params)) {
    searchParams.set(key, value)
  }

  if (cursor) {
    searchParams.set('cursor', cursor)
  }

  return url
}

/** Fetches one page from an RBAC collection and preserves the server response type. */
async function fetchRbacPage<T>(url: URL): Promise<CursorResponse<T>> {
  const token = await getAuthToken()

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    throw await buildHttpError(
      'Failed to fetch RBAC data',
      response,
      RBAC_ERROR_DETAIL_LIMIT,
    )
  }

  return (await response.json()) as CursorResponse<T>
}

/** Collects all pages for one RBAC collection. */
async function fetchAllPages<T>(
  endpoint: RbacEndpoint,
  params: Record<string, string>,
): Promise<T[]> {
  const baseUrl = getApiBaseUrl()

  return fetchAllCursorPages((cursor) => {
    const url = buildRbacPageUrl(baseUrl, endpoint, params, cursor)
    return fetchRbacPage<T>(url)
  }, 'RBAC')
}

/** Loads roles and features for the RBAC management screen. */
export const getRbacData = createServerFn({ method: 'GET' }).handler(
  async (): Promise<RbacData> => {
    const roles = await fetchAllPages<Role>('/api/rbac/roles', {
      include_permissions: 'true',
    })
    const features = await fetchAllPages<Feature>('/api/rbac/features', {})
    return { roles, features }
  },
)

/** Changes whether one RBAC feature is enabled. */
export const setRbacFeatureEnabled = createServerFn({ method: 'POST' })
  .validator(
    z.object({ id: z.number().int().positive(), enabled: z.boolean() }),
  )
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL(`/api/rbac/features/${data.id}`, baseUrl)
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ enabled: data.enabled }),
    })

    if (!response.ok) {
      throw new Error('Failed to update feature')
    }

    return data
  })

const roleFieldsSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim(),
})

/** Creates a role without changing its permission assignments. */
export const createRbacRole = createServerFn({ method: 'POST' })
  .validator(roleFieldsSchema)
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL('/api/rbac/roles', baseUrl)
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
      throw new Error('Failed to create role')
    }

    invalidateRoleOptionsCache()
    return (await response.json()) as Role
  })

/** Updates a role's name and description. */
export const updateRbacRole = createServerFn({ method: 'POST' })
  .validator(roleFieldsSchema.extend({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const { id, ...fields } = data
    const endpoint = new URL(`/api/rbac/roles/${id}`, baseUrl)
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(fields),
    })

    if (!response.ok) {
      throw new Error('Failed to update role')
    }

    invalidateRoleOptionsCache()
    return data
  })

/** Replaces the permission assignments for one role. */
export const setRbacRolePermissions = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.number().int().positive(),
      permission_ids: z.array(z.number().int().positive()),
    }),
  )
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL(`/api/rbac/roles/${data.id}/permissions`, baseUrl)
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ permission_ids: data.permission_ids }),
    })

    if (!response.ok) {
      throw new Error('Failed to update role permissions')
    }

    return data
  })

/** Deletes a role by ID. */
export const deleteRbacRole = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL(`/api/rbac/roles/${data.id}`, baseUrl)
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to delete role')
    }

    invalidateRoleOptionsCache()
    return { id: data.id }
  })
