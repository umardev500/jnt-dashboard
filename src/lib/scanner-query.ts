import { z } from 'zod'
import { DEFAULT_DIRECTORY_PAGE_LIMIT, MAX_API_PAGE_LIMIT } from './pagination'
import { scannerStatuses } from '../types/scanner'

export const DEFAULT_SCANNER_LIMIT = DEFAULT_DIRECTORY_PAGE_LIMIT
export const scannerCursorSchema = z.string().regex(/^[A-Za-z0-9_-]+$/)

/** Shared by the route and server function so both accept the same filters. */
export const scannerQuerySchema = z.object({
  q: z.string().trim().min(1).optional(),
  status: z.enum(scannerStatuses).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_API_PAGE_LIMIT).optional(),
  cursor: scannerCursorSchema.optional(),
  deleted: z.coerce.boolean().optional(),
})

export type ScannerQuery = z.infer<typeof scannerQuerySchema>
