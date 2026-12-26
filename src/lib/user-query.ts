import { z } from 'zod'
import { DEFAULT_DIRECTORY_PAGE_LIMIT, MAX_API_PAGE_LIMIT } from './pagination'

export const DEFAULT_USER_LIMIT = DEFAULT_DIRECTORY_PAGE_LIMIT

/** Shared by the user route and server function for the list endpoint. */
export const userQuerySchema = z.object({
  q: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_API_PAGE_LIMIT).optional(),
  cursor: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .optional(),
  role_id: z.coerce.number().int().positive().optional(),
  deleted: z
    .preprocess((value) => value === true || value === 'true', z.boolean())
    .optional(),
})

export type UserQuery = z.infer<typeof userQuerySchema>
