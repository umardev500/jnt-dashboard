/** Props shared by small on/off controls across settings surfaces. */
export type ToggleSwitchProps = {
  checked: boolean
  label: string
  disabled?: boolean
  loading?: boolean
  stateLabel?: string
  className?: string
  onCheckedChange: (checked: boolean) => void
}

/** A compact, accessible switch with an in-track saving indicator. */
export function ToggleSwitch({
  checked,
  label,
  disabled = false,
  loading = false,
  stateLabel,
  className,
  onCheckedChange,
}: ToggleSwitchProps) {
  const classes = [
    'toggle-switch',
    checked ? 'is-on' : '',
    stateLabel ? 'has-state-label' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type="button"
      role="switch"
      className={classes}
      aria-checked={checked}
      aria-busy={loading || undefined}
      aria-label={loading ? `Saving ${label}` : label}
      disabled={disabled || loading}
      onClick={() => onCheckedChange(!checked)}
    >
      <span className="toggle-switch-track" aria-hidden="true">
        {loading ? (
          <span className="toggle-switch-spinner" />
        ) : (
          <span className="toggle-switch-thumb" />
        )}
      </span>
      {stateLabel && <span className="toggle-switch-state">{stateLabel}</span>}
    </button>
  )
}
