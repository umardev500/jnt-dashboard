import { z } from 'zod'

export const DEFAULT_USER_LIMIT = 10

/** Shared by the user route and server function for the list endpoint. */
export const userQuerySchema = z.object({
  q: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  cursor: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .optional(),
  role_id: z.coerce.number().int().positive().optional(),
  deleted: z.preprocess(
    (value) => value === true || value === 'true',
    z.boolean(),
  ).optional(),
})

export type UserQuery = z.infer<typeof userQuerySchema>
