/** Recent checkout activity embedded in the dashboard response. */
export interface RecentActivityItem {
  id: number
  scanner_id: number
  asset_tag: string
  user: {
    id: number
    name: string
    username?: string
  }
  checked_out_at: string
  returned_at?: string | null
  checkout_photo_url?: string | null
  return_photo_url?: string | null
}

/** Summary counts and recent activity shown on the dashboard. */
export interface OverviewResponse {
  users: {
    total: number
  }
  scanners: {
    total: number
    available: number
    in_use: number
    maintenance: number
    broken: number
  }
  usage: {
    active_checkouts: number
    total_records: number
  }
  recent_activity: RecentActivityItem[]
}
