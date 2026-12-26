import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { scannerQuerySchema } from '../lib/scanner-query'
import type { ScannerQuery } from '../lib/scanner-query'
import type { Scanner, ScannerResponse } from '../types/scanner'
import { getAuthToken } from './auth'

export const getScanners = createServerFn({ method: 'GET' })
  .validator((input: ScannerQuery | undefined) =>
    scannerQuerySchema.parse(input ?? {}),
  )
  .handler(async ({ data }): Promise<ScannerResponse> => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')

    const url = new URL('/api/scanners', baseUrl)
    if (data.q !== undefined) url.searchParams.set('q', data.q)
    if (data.status !== undefined) url.searchParams.set('status', data.status)
    if (data.limit !== undefined)
      url.searchParams.set('limit', String(data.limit))
    if (data.cursor !== undefined) url.searchParams.set('cursor', data.cursor)
    if (data.deleted) url.searchParams.set('deleted', 'true')

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
    })
    if (!response.ok) throw new Error('Failed to fetch scanners')
    return (await response.json()) as ScannerResponse
  })

export const updateScannerStatus = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.number().int().positive(),
      status: z.enum(['available', 'broken']),
    }),
  )
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const scanner = await fetchScanner(data.id)
    if (scanner.status === 'maintenance') {
      throw new Error('Manage this scanner from the maintenance page')
    }

    const response = await fetch(
      new URL(`/api/scanners/${data.id}/status`, baseUrl),
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await getAuthToken()}`,
        },
        body: JSON.stringify({ status: data.status }),
      },
    )
    if (!response.ok) throw new Error('Failed to update scanner status')
    return data
  })

export const deleteScanner = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const response = await fetch(new URL(`/api/scanners/${data.id}`, baseUrl), {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
    })
    if (!response.ok) throw new Error('Failed to delete scanner')
    return { id: data.id }
  })

export const updateScanner = createServerFn({ method: 'POST' })
  .validator(
    z.object({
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
    }).refine(({ id: _id, ...fields }) => Object.keys(fields).length > 0),
  )
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const { id, ...fields } = data
    const response = await fetch(new URL(`/api/scanners/${id}`, baseUrl), {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
      body: JSON.stringify(fields),
    })
    if (!response.ok) throw new Error('Failed to update scanner')
    return data
  })

export const restoreScanner = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const response = await fetch(
      new URL(`/api/scanners/${data.id}/restore`, baseUrl),
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${await getAuthToken()}`,
        },
      },
    )
    if (!response.ok) throw new Error('Failed to restore scanner')
    return { id: data.id }
  })

export const hardDeleteScanner = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const response = await fetch(
      new URL(`/api/scanners/${data.id}/hard`, baseUrl),
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${await getAuthToken()}` },
      },
    )
    if (!response.ok) throw new Error('Failed to permanently delete scanner')
    return { id: data.id }
  })

export const startScannerMaintenance = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.number().int().positive(),
      issue: z.string().trim().min(1),
    }),
  )
  .handler(async ({ data }) => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const scanner = await fetchScanner(data.id)
    if (scanner.status === 'maintenance') {
      throw new Error('Manage this scanner from the maintenance page')
    }

    const response = await fetch(
      new URL(`/api/scanners/${data.id}/maintenance`, baseUrl),
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await getAuthToken()}`,
        },
        body: JSON.stringify({ issue: data.issue }),
      },
    )
    if (!response.ok) throw new Error('Failed to start scanner maintenance')
    return data
  })

export const getScanner = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(({ data }): Promise<Scanner> => fetchScanner(data.id))

async function fetchScanner(id: number): Promise<Scanner> {
  const baseUrl = process.env.BASE_URL
  if (!baseUrl) throw new Error('BASE_URL is not configured')
  const response = await fetch(new URL(`/api/scanners/${id}`, baseUrl), {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await getAuthToken()}`,
    },
  })
  if (!response.ok) throw new Error('Failed to load scanner')
  return (await response.json()) as Scanner
}
