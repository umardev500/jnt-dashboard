import { createServerFn } from '@tanstack/react-start'
import type { OverviewResponse } from '../types/overview'

export const getOverview = createServerFn({ method: 'GET' }).handler(
  async (): Promise<OverviewResponse> => {
    const endpoint = process.env.OVERVIEW_API_URL
    if (endpoint) {
      const response = await fetch(endpoint)
      if (!response.ok) throw new Error('Failed to fetch overview')
      return (await response.json()) as OverviewResponse
    }

    return {
      users: { total: 1 },
      scanners: {
        total: 7,
        available: 4,
        in_use: 1,
        maintenance: 1,
        broken: 1,
      },
      usage: {
        active_checkouts: 1,
        total_records: 20,
      },
      recent_activity: [
        {
          id: 20,
          scanner_id: 12,
          asset_tag: 'SCN-TEST-0015',
          user_id: 1,
          user_name: 'Development User',
          username: 'developer',
          checked_out_at: '2026-12-17T22:19:46.064692+07:00',
        },
        {
          id: 19,
          scanner_id: 13,
          asset_tag: 'SCANNER BAGGING',
          user_id: 1,
          user_name: 'Development User',
          username: 'developer',
          checked_out_at: '2026-12-16T19:58:52.34818+07:00',
          returned_at: '2026-12-16T20:01:30.999787+07:00',
        },
        {
          id: 18,
          scanner_id: 13,
          asset_tag: 'SCANNER BAGGING',
          user_id: 1,
          user_name: 'Development User',
          username: 'developer',
          checked_out_at: '2026-12-16T19:53:12.396175+07:00',
          returned_at: '2026-12-16T19:58:01.129297+07:00',
        },
        {
          id: 17,
          scanner_id: 13,
          asset_tag: 'SCANNER BAGGING',
          user_id: 1,
          user_name: 'Development User',
          username: 'developer',
          checked_out_at: '2026-12-16T19:48:36.41691+07:00',
          returned_at: '2026-12-16T19:53:03.085128+07:00',
        },
        {
          id: 16,
          scanner_id: 9,
          asset_tag: 'SCN-TESTTTT-001',
          user_id: 1,
          user_name: 'Development User',
          username: 'developer',
          checked_out_at: '2026-12-16T19:38:30.954877+07:00',
          returned_at: '2026-12-19T02:47:17.100116+07:00',
        },
      ],
    }
  },
)
