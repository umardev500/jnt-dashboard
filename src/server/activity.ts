import { createServerFn } from '@tanstack/react-start'
import type { RecentActivityItem } from '../types/overview'
import { getOverview } from './overview'

export const getActivity = createServerFn({ method: 'GET' }).handler(
  async (): Promise<RecentActivityItem[]> => {
    const endpoint = process.env.ACTIVITY_API_URL
    if (endpoint) {
      const response = await fetch(endpoint)
      if (!response.ok) throw new Error('Failed to fetch activity')
      return (await response.json()) as RecentActivityItem[]
    }
    const overview = await getOverview()
    return overview.recent_activity
  },
)
