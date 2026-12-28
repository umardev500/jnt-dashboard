import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { SettingKey, SettingsList } from '../types/settings'
import { getAuthToken } from './auth'
import { buildHttpError, getApiBaseUrl } from './http'

const settingKeySchema = z.enum([
  'auth.single_session_per_user',
  'scanners.checkout_photo_required',
  'scanners.return_photo_required',
]) satisfies z.ZodType<SettingKey>

const updateSettingSchema = z.object({
  key: settingKeySchema,
  value: z.boolean(),
})

/** Loads the backend's settings catalog and current boolean values. */
export const getSettings = createServerFn({ method: 'GET' }).handler(
  async (): Promise<SettingsList> => {
    const endpoint = new URL('/api/settings', getApiBaseUrl())
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to fetch settings', response)
    }

    return (await response.json()) as SettingsList
  },
)

/** Saves one setting using its endpoint-specific payload shape. */
export const updateSetting = createServerFn({ method: 'POST' })
  .validator((input: unknown) => updateSettingSchema.parse(input))
  .handler(async ({ data }) => {
    const [category, name] = data.key.split('.')
    const isSessionPolicy = data.key === 'auth.single_session_per_user'
    const path = isSessionPolicy
      ? '/api/settings/session-policy'
      : `/api/settings/${category}/${name}`
    const body = isSessionPolicy
      ? { single_session_per_user: data.value }
      : { value: data.value }
    const endpoint = new URL(path, getApiBaseUrl())
    const token = await getAuthToken()
    const response = await fetch(endpoint, {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      throw await buildHttpError('Failed to update setting', response)
    }

    return data
  })
