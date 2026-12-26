import { createServerFn } from '@tanstack/react-start'
import type { OverviewResponse } from '../types/overview'
import { getAuthToken } from './auth'
import { buildHttpError, getApiBaseUrl } from './http'

/** Loads dashboard summary counts and recent scanner activity. */
export const getOverview = createServerFn({ method: 'GET' }).handler(
  async (): Promise<OverviewResponse> => {
    const baseUrl = getApiBaseUrl()
    const endpoint = new URL('/api/overview', baseUrl)
    const token = await getAuthToken()

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to fetch overview', response)
    }

    return (await response.json()) as OverviewResponse
  },
)
