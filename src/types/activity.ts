import type { RecentActivityItem } from './overview'
import type { CursorMeta } from './pagination'

/** Checkout and return record as returned by the scanner history API. */
export interface ActivityApiItem {
  id: number
  scanner_id: number
  asset_tag: string
  user: { id: number; name: string; username?: string }
  checked_out_at: string
  returned_at?: string | null
  checkout_photo_url?: string | null
  return_photo_url?: string | null
}

/** A cursor page of scanner activity records. */
export interface ActivityApiResponse {
  items: ActivityApiItem[]
  meta: CursorMeta
}

/** Converts dashboard activity into the history table's API item shape. */
export function toActivityItem(item: RecentActivityItem): ActivityApiItem {
  return {
    id: item.id,
    scanner_id: item.scanner_id,
    asset_tag: item.asset_tag,
    user: item.user,
    checked_out_at: item.checked_out_at,
    returned_at: item.returned_at,
    checkout_photo_url: item.checkout_photo_url,
    return_photo_url: item.return_photo_url,
  }
}
