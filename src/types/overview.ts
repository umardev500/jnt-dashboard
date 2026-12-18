export interface RecentActivityItem {
  id: number
  scanner_id: number
  asset_tag: string
  user_id: number
  user_name: string
  username: string
  checked_out_at: string
  returned_at?: string
}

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