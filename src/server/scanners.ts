import { createServerFn } from '@tanstack/react-start'
import { scannerQuerySchema } from '../lib/scanner-query'
import type { ScannerQuery } from '../lib/scanner-query'
import type { ScannerResponse } from '../types/scanner'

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

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${process.env.API_TOKEN}`,
      },
    })
    if (!response.ok) throw new Error('Failed to fetch scanners')
    return (await response.json()) as ScannerResponse
  })
