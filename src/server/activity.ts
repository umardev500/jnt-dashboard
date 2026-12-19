import { createServerFn } from '@tanstack/react-start'
import type { RecentActivityItem } from '../types/overview'
import { toActivityItem } from '../types/activity'
import type { ActivityApiResponse } from '../types/activity'

function normalizeActivity(
  data: ActivityApiResponse | RecentActivityItem[],
): ActivityApiResponse {
  if (Array.isArray(data)) {
    return {
      items: data.map(toActivityItem),
      pagination: { limit: data.length, has_more: false },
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
  pagination: { limit: 20, has_more: false },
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
    (input: { scannerId: number; limit: number; active?: boolean }) => {
      if (!Number.isSafeInteger(input.scannerId) || input.scannerId < 1) {
        throw new Error('Invalid scanner ID')
      }
      if (
        !Number.isSafeInteger(input.limit) ||
        input.limit < 1 ||
        input.limit > 100
      ) {
        throw new Error('Invalid history limit')
      }
      if (input.active !== undefined && typeof input.active !== 'boolean') {
        throw new Error('Invalid active filter')
      }
      return input
    },
  )
  .handler(async ({ data }): Promise<ActivityApiResponse> => {
    const baseUrl =
      process.env.SCANNER_HISTORY_API_BASE_URL ?? 'http://localhost:3001'
    const url = new URL(`/api/scanners/${data.scannerId}/history`, baseUrl)
    url.searchParams.set('limit', String(data.limit))
    if (data.active !== undefined)
      url.searchParams.set('active', String(data.active))
    const response = await fetch(url)
    if (!response.ok) throw new Error('Failed to fetch scanner history')
    return (await response.json()) as ActivityApiResponse
  })
