import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { scannerQuerySchema } from '../lib/scanner-query'
import type { ScannerQuery } from '../lib/scanner-query'
import type { Scanner, ScannerResponse } from '../types/scanner'
import { getAuthToken } from './auth'
import { getApiBaseUrl } from './http'

/** Builds the scanner inventory URL from validated filters. */
function buildScannersUrl(baseUrl: string, query: ScannerQuery): URL {
  const url = new URL('/api/scanners', baseUrl)
  const params = url.searchParams

  if (query.q !== undefined) {
    params.set('q', query.q)
  }

  if (query.status !== undefined) {
    params.set('status', query.status)
  }

  if (query.limit !== undefined) {
    params.set('limit', String(query.limit))
  }

  if (query.cursor !== undefined) {
    params.set('cursor', query.cursor)
  }

  if (query.deleted) {
    params.set('deleted', 'true')
  }

  return url
}

/** Lists scanners using the validated cursor, search, status, and deletion filters. */
export const getScanners = createServerFn({ method: 'GET' })
  .validator((input: ScannerQuery | undefined) =>
    scannerQuerySchema.parse(input ?? {}),
  )
  .handler(async ({ data }): Promise<ScannerResponse> => {
    const baseUrl = getApiBaseUrl()
    const endpoint = buildScannersUrl(baseUrl, data)
    const token = await getAuthToken()

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to fetch scanners')
    }

    return (await response.json()) as ScannerResponse
  })

/** Applies an administrator-supported scanner status change. */
export const updateScannerStatus = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.number().int().positive(),
      status: z.enum(['available', 'broken']),
    }),
  )
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const scanner = await fetchScanner(data.id)

    if (scanner.status === 'maintenance') {
      throw new Error('Manage this scanner from the maintenance page')
    }

    const endpoint = new URL(`/api/scanners/${data.id}/status`, baseUrl)
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: data.status }),
    })

    if (!response.ok) {
      throw new Error('Failed to update scanner status')
    }

    return data
  })

/** Soft-deletes a scanner so it can still be restored. */
export const deleteScanner = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL(`/api/scanners/${data.id}`, baseUrl)
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to delete scanner')
    }

    return { id: data.id }
  })

/** Updates the editable descriptive fields of a scanner. */
export const updateScanner = createServerFn({ method: 'POST' })
  .validator(
    z
      .object({
        id: z.number().int().positive(),
        name: z.string().trim().min(1).optional(),
        asset_tag: z.string().trim().min(1).optional(),
        model: z.string().trim().min(1).optional(),
        serial_number: z.string().trim().min(1).optional(),
        android_id: z.string().nullable().optional(),
        manufacturer: z.string().optional(),
        brand: z.string().optional(),
        device: z.string().optional(),
        product: z.string().optional(),
        android_version: z.string().optional(),
        sdk_int: z.number().int().nonnegative().optional(),
      })
      .refine(({ id: _id, ...fields }) => Object.keys(fields).length > 0),
  )
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const { id, ...fields } = data
    const endpoint = new URL(`/api/scanners/${id}`, baseUrl)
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
      throw new Error('Failed to update scanner')
    }

    return data
  })

/** Restores a soft-deleted scanner. */
export const restoreScanner = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL(`/api/scanners/${data.id}/restore`, baseUrl)
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to restore scanner')
    }

    return { id: data.id }
  })

/** Permanently deletes a scanner record. */
export const hardDeleteScanner = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL(`/api/scanners/${data.id}/hard`, baseUrl)
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!response.ok) {
      throw new Error('Failed to permanently delete scanner')
    }

    return { id: data.id }
  })

/** Starts scanner maintenance with the supplied issue description. */
export const startScannerMaintenance = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.number().int().positive(),
      issue: z.string().trim().min(1),
    }),
  )
  .handler(async ({ data }) => {
    const baseUrl = getApiBaseUrl()
    const scanner = await fetchScanner(data.id)

    if (scanner.status === 'maintenance') {
      throw new Error('Manage this scanner from the maintenance page')
    }

    const endpoint = new URL(`/api/scanners/${data.id}/maintenance`, baseUrl)
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ issue: data.issue }),
    })

    if (!response.ok) {
      throw new Error('Failed to start scanner maintenance')
    }

    return data
  })

/** Loads one scanner record by its positive numeric ID. */
export const getScanner = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(({ data }): Promise<Scanner> => fetchScanner(data.id))

async function fetchScanner(id: number): Promise<Scanner> {
  const baseUrl = getApiBaseUrl()
  const endpoint = new URL(`/api/scanners/${id}`, baseUrl)
  const token = await getAuthToken()
  const response = await fetch(endpoint, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    throw new Error('Failed to load scanner')
  }

  return (await response.json()) as Scanner
}
