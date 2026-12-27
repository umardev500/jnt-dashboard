import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { z } from 'zod'
import { getScanner } from '../server/scanners'
import { ScannerStatusBadge } from '../components/scanner-details'
import { requirePermission } from '../lib/permission-guard'

export const Route = createFileRoute('/maintenance')({
  beforeLoad: ({ context }) =>
    requirePermission(
      context.authProfile,
      'scanners.maintenance',
      context.authProfileError,
    ),
  validateSearch: z.object({ scannerId: z.coerce.number().int().positive() }),
  loaderDeps: ({ search }) => ({ scannerId: search.scannerId }),
  loader: ({ deps }) => getScanner({ data: { id: deps.scannerId } }),
  component: MaintenancePage,
})

function MaintenancePage() {
  const scanner = Route.useLoaderData()
  return (
    <div className="inventory-view">
      <Link to="/manage/scanners" className="back-link">
        <ArrowLeftIcon />
        Back to scanners
      </Link>
      <div className="page-heading">
        <div>
          <h1>Scanner maintenance</h1>
          <p>Maintenance details for {scanner.name}.</p>
        </div>
      </div>
      <section className="panel scanner-maintenance-panel">
        <div className="scanner-dialog-header">
          <h2>{scanner.name}</h2>
          <ScannerStatusBadge status={scanner.status} />
        </div>
        <dl className="scanner-detail-list">
          <div>
            <dt>Asset tag</dt>
            <dd>{scanner.asset_tag}</dd>
          </div>
          <div>
            <dt>Reported issue</dt>
            <dd>{scanner.issue || 'No issue description available.'}</dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
