import { z } from 'zod'
import { DEFAULT_DIRECTORY_PAGE_LIMIT, MAX_API_PAGE_LIMIT } from './pagination'

export const DEFAULT_SESSION_LIMIT = DEFAULT_DIRECTORY_PAGE_LIMIT

/** Query fields supported by the administrator session list endpoint. */
export const sessionQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_API_PAGE_LIMIT).optional(),
  cursor: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .optional(),
  user_id: z.coerce.number().int().positive().optional(),
  active: z
    .preprocess(
      (value) =>
        value === true || value === 'true'
          ? true
          : value === false || value === 'false'
            ? false
            : undefined,
      z.boolean(),
    )
    .optional(),
  q: z.string().trim().min(1).optional(),
})

export type SessionQuery = z.infer<typeof sessionQuerySchema>
