import { createServerFn } from '@tanstack/react-start'
import { scannerHistoryQuerySchema } from '../lib/activity-query'
import type { ScannerHistoryQuery } from '../lib/activity-query'
import type { RecentActivityItem } from '../types/overview'
import { toActivityItem } from '../types/activity'
import type { ActivityApiResponse } from '../types/activity'
import { getAuthToken } from './auth'
import { buildHttpError, getApiBaseUrl } from './http'

/** Normalizes the legacy array payload to the cursor page shape used by the UI. */
function normalizeActivity(
  data: ActivityApiResponse | RecentActivityItem[],
): ActivityApiResponse {
  if (Array.isArray(data)) {
    return {
      items: data.map(toActivityItem),
      meta: {
        per_page: data.length,
        next_cursor: '',
        prev_cursor: '',
        has_more: false,
      },
    }
  }
  return data
}

/** Resolves backend-relative photo paths against the configured API origin. */
function resolveActivityPhotoUrl(
  photoUrl: string | null | undefined,
  baseUrl: string,
): string | null | undefined {
  if (!photoUrl) return photoUrl

  return new URL(photoUrl, baseUrl).toString()
}

/** Makes transaction photo URLs usable by the browser, including relative paths. */
function resolveActivityPhotoUrls(
  response: ActivityApiResponse,
  baseUrl: string,
): ActivityApiResponse {
  return {
    ...response,
    items: response.items.map((item) => ({
      ...item,
      checkout_photo_url: resolveActivityPhotoUrl(
        item.checkout_photo_url,
        baseUrl,
      ),
      return_photo_url: resolveActivityPhotoUrl(item.return_photo_url, baseUrl),
    })),
  }
}

/** Builds the scanner history URL using the API's snake_case query keys. */
function buildScannerHistoryUrl(
  baseUrl: string,
  query: ScannerHistoryQuery,
): URL {
  const url = new URL('/api/scanners/history', baseUrl)
  const params = url.searchParams

  params.set('limit', String(query.limit))

  if (query.cursor) {
    params.set('cursor', query.cursor)
  }

  if (query.scannerId !== undefined) {
    params.set('scanner_id', String(query.scannerId))
  }

  if (query.active !== undefined) {
    params.set('active', String(query.active))
  }

  if (query.q?.trim()) {
    params.set('q', query.q.trim())
  }

  if (query.userId !== undefined) {
    params.set('user_id', String(query.userId))
  }

  return url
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
  meta: { per_page: 20, next_cursor: '', prev_cursor: '', has_more: false },
}

/** Loads recent activity for the overview page. */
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

/** Lists scanner history using the API's cursor and optional filters. */
export const getScannerHistory = createServerFn({ method: 'GET' })
  .validator(scannerHistoryQuerySchema)
  .handler(async ({ data }): Promise<ActivityApiResponse> => {
    const baseUrl = getApiBaseUrl()
    const endpoint = buildScannerHistoryUrl(baseUrl, data)
    const token = await getAuthToken()

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to fetch scanner history', response)
    }

    const result = (await response.json()) as ActivityApiResponse
    return resolveActivityPhotoUrls(result, baseUrl)
  })
