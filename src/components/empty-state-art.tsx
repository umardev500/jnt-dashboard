/**
 * Shared static illustration used by empty table and directory states.
 * Keep the class names in sync with `history-table.css` for both color themes.
 */
export function EmptyStateArt() {
  return (
    <div className="activity-empty-art" aria-hidden="true">
      <span className="activity-empty-orbit" />
      <svg viewBox="0 0 88 72" fill="none">
        <rect x="14" y="9" width="52" height="54" rx="10" />
        <path d="M27 25h25M27 35h18M27 45h12" />
        <circle cx="62" cy="49" r="13" />
        <path d="m71 58 8 8" />
      </svg>
      <span className="activity-empty-spark activity-empty-spark-one">✦</span>
      <span className="activity-empty-spark activity-empty-spark-two">·</span>
    </div>
  )
}
