import type { RecentActivityItem } from './overview'

export interface ActivityApiItem {
  id: number
  scanner_id: number
  asset_tag: string
  user: { id: number; name: string; username: string }
  checked_out_at: string
  returned_at?: string | null
}

export interface ActivityApiResponse {
  items: ActivityApiItem[]
  meta: {
    per_page: number
    next_cursor?: string
    prev_cursor?: string
    has_more: boolean
  }
}
export function toActivityItem(item: RecentActivityItem): ActivityApiItem {
  return {
    id: item.id,
    scanner_id: item.scanner_id,
    asset_tag: item.asset_tag,
    user: { id: item.user_id, name: item.user_name, username: item.username },
    checked_out_at: item.checked_out_at,
    returned_at: item.returned_at,
  }
}
