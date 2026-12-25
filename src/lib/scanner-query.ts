import { z } from 'zod'
import { scannerStatuses } from '../types/scanner'

export const DEFAULT_SCANNER_LIMIT = 10
export const scannerCursorSchema = z.string().regex(/^[A-Za-z0-9_-]+$/)

/** Shared by the route and server function so both accept the same filters. */
export const scannerQuerySchema = z.object({
  q: z.string().trim().min(1).optional(),
  status: z.enum(scannerStatuses).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  cursor: scannerCursorSchema.optional(),
  deleted: z.coerce.boolean().optional(),
})

export type ScannerQuery = z.infer<typeof scannerQuerySchema>
