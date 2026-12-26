import { createServerFn } from '@tanstack/react-start'
import type { OverviewResponse } from '../types/overview'
import { getAuthToken } from './auth'

export const getOverview = createServerFn({ method: 'GET' }).handler(
  async (): Promise<OverviewResponse> => {
    const baseUrl = process.env.BASE_URL
    if (!baseUrl) throw new Error('BASE_URL is not configured')

    const response = await fetch(new URL('/api/overview', baseUrl), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${await getAuthToken()}`,
      },
    })
    if (!response.ok) {
      const details = (await response.text()).slice(0, 500)
      throw new Error(
        `Failed to fetch overview (${response.status} ${response.statusText})${details ? `: ${details}` : ''}`,
      )
    }
    return (await response.json()) as OverviewResponse
  },
)
