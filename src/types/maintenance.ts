import type { CursorMeta } from './pagination'

/** Status values returned for scanner maintenance records and history steps. */
export const maintenanceStatuses = [
  'reported',
  'in_progress',
  'completed',
] as const

export type MaintenanceStatus = (typeof maintenanceStatuses)[number]

/** Public user fields embedded in maintenance records and activity steps. */
export interface MaintenanceUserSummary {
  id: number
  name: string
  username?: string
}

/** A single state change recorded in a maintenance timeline. */
export interface MaintenanceStep {
  id: number
  maintenance_id: number
  status: MaintenanceStatus
  actor_id: number
  actor: MaintenanceUserSummary
  created_at: string
  diagnosis: string
  repair_notes: string
  service_provider: string
  cost_cents?: number
}

/** Full maintenance record returned by the scanner maintenance endpoint. */
export interface MaintenanceRecord {
  id: number
  scanner_id: number
  asset_tag: string
  scanner_name: string
  reported_by_id: number
  reported_by: MaintenanceUserSummary
  issue: string
  status: MaintenanceStatus
  diagnosis?: string
  repair_notes?: string
  service_provider?: string
  cost_cents?: number
  reported_at: string
  started_at?: string
  completed_at?: string
  maintenance: MaintenanceStep[]
}

/** Cursor-paginated maintenance records returned for a scanner. */
export interface ScannerMaintenanceResponse {
  items: MaintenanceRecord[]
  meta: CursorMeta
}
