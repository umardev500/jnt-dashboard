/** All scanner states that may be returned by the API. */
export const scannerStatuses = [
  'available',
  'in_use',
  'maintenance',
  'broken',
] as const
/** Scanner status values returned by the API. */
export type ScannerStatus = (typeof scannerStatuses)[number]

/** States an administrator can set directly. */
export const manualScannerStatuses = [
  'available',
  'maintenance',
  'broken',
] as const
/** Status values accepted by the manual status action. */
export type ManualScannerStatus = (typeof manualScannerStatuses)[number]

/** Request body variants supported by the scanner status endpoint. */
export type ScannerStatusChange =
  { status: 'available' | 'broken' } | { status: 'maintenance'; issue: string }

/** Scanner record returned by the inventory API. */
export interface Scanner {
  id: number
  asset_tag: string
  name: string
  model: string
  serial_number: string
  android_id: string | null
  manufacturer: string
  brand: string
  device: string
  product: string
  android_version: string
  sdk_int: number
  status: ScannerStatus
  issue?: string | null
  last_used_by?: { id: number; name: string; username: string } | null
}

/** Cursor-paginated scanner inventory response. */
export interface ScannerResponse {
  items: Scanner[]
  meta: {
    per_page: number
    next_cursor?: string
    prev_cursor?: string
    has_more: boolean
  }
}
