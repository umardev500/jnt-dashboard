import { QrCodeIcon } from '@heroicons/react/24/outline'

export function TableIdentity({
  title,
  subtitle,
  kind,
}: {
  title: string
  subtitle: string
  kind: 'scanner' | 'user'
}) {
  const initials = title
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
  return (
    <div className="table-identity">
      <span className={`identity-mark ${kind}`} aria-hidden="true">
        {kind === 'scanner' ? <QrCodeIcon /> : initials || 'U'}
      </span>
      <span className="identity-copy">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </span>
    </div>
  )
}
