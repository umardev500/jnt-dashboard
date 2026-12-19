/**
 * The API expects the last ID on a page as unpadded Base64.
 * For example, ID 5 becomes NQ.
 */
export function encodeScannerCursor(id: number) {
  return btoa(String(id)).replace(/=+$/, '')
}

/**
 * The API only supports moving backward through IDs. Keep earlier cursors in
 * the URL so Previous also works after a refresh.
 */
export function nextScannerCursor(
  nextCursor: string,
  cursor: string | undefined,
  trail: string[] = [],
) {
  return {
    cursor: nextCursor,
    trail: cursor === undefined ? undefined : [...trail, cursor],
  }
}

export function previousScannerCursor(trail: string[] = []) {
  return {
    cursor: trail.at(-1),
    trail: trail.length > 1 ? trail.slice(0, -1) : undefined,
  }
}
