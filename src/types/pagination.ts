/** Cursor metadata shared by all API list responses. Empty cursors mean absent. */
export interface CursorMeta {
  per_page: number
  next_cursor: string
  prev_cursor: string
  has_more: boolean
}
