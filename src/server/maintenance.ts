import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { getAuthToken } from './auth'
import { buildHttpError, getApiBaseUrl } from './http'
import type { ScannerMaintenanceResponse } from '../types/maintenance'

const DEFAULT_MAINTENANCE_LIMIT = 100
const maintenanceStatusSchema = z.enum(['reported', 'in_progress', 'completed'])

/** Loads one scanner's maintenance records using optional cursor filters. */
export const getScannerMaintenance = createServerFn({ method: 'GET' })
  .validator(
    z.object({
      scannerId: z.number().int().positive(),
      limit: z
        .number()
        .int()
        .positive()
        .max(100)
        .default(DEFAULT_MAINTENANCE_LIMIT),
      active: z.boolean().optional(),
      cursor: z.string().optional(),
    }),
  )
  .handler(async ({ data }): Promise<ScannerMaintenanceResponse> => {
    const endpoint = new URL(
      `/api/scanners/${data.scannerId}/maintenance`,
      getApiBaseUrl(),
    )
    endpoint.searchParams.set('limit', String(data.limit))

    if (data.active !== undefined) {
      endpoint.searchParams.set('active', String(data.active))
    }

    if (data.cursor) {
      endpoint.searchParams.set('cursor', data.cursor)
    }

    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw await buildHttpError(
        'Failed to fetch scanner maintenance',
        response,
      )
    }

    return (await response.json()) as ScannerMaintenanceResponse
  })

/** Advances a maintenance record and sends the fields required for that step. */
export const updateScannerMaintenance = createServerFn({ method: 'POST' })
  .validator(
    z.discriminatedUnion('status', [
      z.object({
        scannerId: z.number().int().positive(),
        maintenanceId: z.number().int().positive(),
        status: z.literal('in_progress'),
        diagnosis: z.string().trim().min(1),
        service_provider: z.string().trim().min(1),
      }),
      z.object({
        scannerId: z.number().int().positive(),
        maintenanceId: z.number().int().positive(),
        status: z.literal('completed'),
        repair_notes: z.string().trim().min(1),
        cost_cents: z.number().int().nonnegative(),
      }),
    ]),
  )
  .handler(async ({ data }) => {
    const { scannerId, maintenanceId, ...body } = data
    const endpoint = new URL(
      `/api/scanners/${scannerId}/maintenance/${maintenanceId}`,
      getApiBaseUrl(),
    )
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to update maintenance', response)
    }

    return { status: data.status }
  })
