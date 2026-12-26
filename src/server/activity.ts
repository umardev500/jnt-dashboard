import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RecentActivityItem } from '../types/overview'
import { toActivityItem } from '../types/activity'
import type { ActivityApiResponse } from '../types/activity'
import { getAuthToken } from './auth'

function normalizeActivity(
  data: ActivityApiResponse | RecentActivityItem[],
): ActivityApiResponse {
  if (Array.isArray(data)) {
    return {
      items: data.map(toActivityItem),
      meta: { per_page: data.length, has_more: false },
    }
  }
  return data
}

const exampleActivity: ActivityApiResponse = {
  items: [
    {
      id: 3,
      scanner_id: 4,
      asset_tag: 'SCN-TEST-001',
      user: { id: 1, name: 'Development User', username: 'developer' },
      checked_out_at: '2026-12-19T20:31:39.709208+07:00',
    },
    {
      id: 2,
      scanner_id: 4,
      asset_tag: 'SCN-TEST-001',
      user: { id: 1, name: 'Development User', username: 'developer' },
      checked_out_at: '2026-12-19T20:30:48.996055+07:00',
      returned_at: '2026-12-19T20:31:08.403557+07:00',
    },
    {
      id: 19,
      scanner_id: 13,
      asset_tag: 'SCANNER BAGGING',
      user: { id: 1, name: 'Development User', username: 'developer' },
      checked_out_at: '2026-12-16T19:58:52.34818+07:00',
      returned_at: '2026-12-16T20:01:30.999787+07:00',
    },
    {
      id: 18,
      scanner_id: 13,
      asset_tag: 'SCANNER BAGGING',
      user: { id: 1, name: 'Development User', username: 'developer' },
      checked_out_at: '2026-12-16T19:53:12.396175+07:00',
      returned_at: '2026-12-16T19:58:01.129297+07:00',
    },
    {
      id: 16,
      scanner_id: 9,
      asset_tag: 'SCN-TESTTTT-001',
      user: { id: 1, name: 'Development User', username: 'developer' },
      checked_out_at: '2026-12-16T19:38:30.954877+07:00',
      returned_at: '2026-12-19T02:47:17.100116+07:00',
    },
  ],
  meta: { per_page: 20, has_more: false },
}

export const getActivity = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ActivityApiResponse> => {
    const endpoint = process.env.ACTIVITY_API_URL
    if (endpoint) {
      const response = await fetch(endpoint)
      if (!response.ok) throw new Error('Failed to fetch activity')
      return normalizeActivity(
        (await response.json()) as ActivityApiResponse | RecentActivityItem[],
      )
    }
    return normalizeActivity(exampleActivity)
  },
)

export const getScannerHistory = createServerFn({ method: 'GET' })
  .validator(
    z.object({
      scannerId: z.number().int().positive().optional(),
      limit: z.number().int().min(1).max(100),
      cursor: z
        .string()
        .min(1)
        .max(2048)
        .regex(/^[A-Za-z0-9_-]+$/)
        .optional(),
      active: z.boolean().optional(),
      q: z.string().trim().optional(),
      userId: z.number().int().positive().optional(),
    }),
  )
  .handler(async ({ data }): Promise<ActivityApiResponse> => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')
    const url = new URL('/api/scanners/history', baseUrl)
    url.searchParams.set('limit', String(data.limit))
    if (data.cursor) url.searchParams.set('cursor', data.cursor)
    if (data.scannerId !== undefined)
      url.searchParams.set('scanner_id', String(data.scannerId))
    if (data.active !== undefined)
      url.searchParams.set('active', String(data.active))
    if (data.q?.trim()) url.searchParams.set('q', data.q.trim())
    if (data.userId !== undefined)
      url.searchParams.set('user_id', String(data.userId))
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
    })
    if (!response.ok) {
      const details = (await response.text()).slice(0, 500)
      throw new Error(
        `Failed to fetch scanner history (${response.status} ${response.statusText})${details ? `: ${details}` : ''}`,
      )
    }
    return (await response.json()) as ActivityApiResponse
  })
