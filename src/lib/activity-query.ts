import { z } from 'zod'
import { MAX_API_PAGE_LIMIT } from './pagination'

export const DEFAULT_ACTIVITY_PAGE_LIMIT = 20
export const MAX_ACTIVITY_PAGE_LIMIT = MAX_API_PAGE_LIMIT

/** Validates filters accepted by the scanner history server function. */
export const scannerHistoryQuerySchema = z.object({
  scannerId: z.number().int().positive().optional(),
  limit: z.number().int().min(1).max(MAX_ACTIVITY_PAGE_LIMIT),
  cursor: z
    .string()
    .min(1)
    .max(2048)
    .regex(/^[A-Za-z0-9_-]+$/)
    .optional(),
  active: z.boolean().optional(),
  q: z.string().trim().optional(),
  userId: z.number().int().positive().optional(),
})

export type ScannerHistoryQuery = z.infer<typeof scannerHistoryQuerySchema>
