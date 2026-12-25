export const scannerStatuses = [
  'available',
  'in_use',
  'maintenance',
  'broken',
] as const
export type ScannerStatus = (typeof scannerStatuses)[number]
export const manualScannerStatuses = [
  'available',
  'maintenance',
  'broken',
] as const
export type ManualScannerStatus = (typeof manualScannerStatuses)[number]
export type ScannerStatusChange =
  { status: 'available' | 'broken' } | { status: 'maintenance'; issue: string }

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

export interface ScannerResponse {
  items: Scanner[]
  meta: {
    per_page: number
    next_cursor?: string
    prev_cursor?: string
    has_more: boolean
  }
}
