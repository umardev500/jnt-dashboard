import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { scannerStatuses } from '../types/scanner'
import type { ScannerResponse } from '../types/scanner'

export const scannerQuerySchema = z.object({
  q: z.string().trim().min(1).optional(),
  status: z.enum(scannerStatuses).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  cursor: z.string().regex(/^[A-Za-z0-9_-]+$/).optional(),
})

export type ScannerQuery = z.infer<typeof scannerQuerySchema>

export const getScanners = createServerFn({ method: 'GET' })
  .validator((input: ScannerQuery | undefined) => scannerQuerySchema.parse(input ?? {}))
  .handler(async ({ data }): Promise<ScannerResponse> => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')

    const url = new URL('/api/scanners', baseUrl)
    if (data.q !== undefined) url.searchParams.set('q', data.q)
    if (data.status !== undefined) url.searchParams.set('status', data.status)
    if (data.limit !== undefined) url.searchParams.set('limit', String(data.limit))
    if (data.cursor !== undefined) url.searchParams.set('cursor', data.cursor)

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${process.env.API_TOKEN}`,
      },
    })
    if (!response.ok) throw new Error('Failed to fetch scanners')
    return (await response.json()) as ScannerResponse
  })
